import type {
  IAutoMovieHumanoidRetargetProps,
  IAutoMovieHumanoidRetargetResult,
  IAutoMovieHumanoidRigCharacterization,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMoviePreserveRetargetContacts,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieRetargetContactProps,
  IAutoMovieRetargetHandContact,
  IAutoMovieSkeletonTopology,
  IAutoMovieValidation,
  IAutoMovieVector3,
  IAutoMovieViolationAppendRangeSink,
  IAutoMovieViolationCollector,
} from "@automovie/interface";
import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieConstraintViolation,
  IAutoMovieJointAxes,
  IAutoMovieKeyframe,
  IAutoMovieProfileBinding,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { IAutoMovieMotion } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineBoneNames } from "../kinematics/AutoMovieEngineBoneNames";
import { AutoMovieEngineHumanoidJointAxes } from "../kinematics/AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineHumanoidRestFrame } from "../rom/AutoMovieEngineHumanoidRestFrame";
import { AutoMovieEngineSpace } from "../space/AutoMovieEngineSpace";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineMotionValidation } from "../validation/AutoMovieEngineMotionValidation";
import { AutoMovieEngineValidation } from "../validation/AutoMovieEngineValidation";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEngineHumanoidLegChains } from "./AutoMovieEngineHumanoidLegChains";
import { AutoMovieEngineMotionPlanting } from "./AutoMovieEngineMotionPlanting";
import type { IAutoMovieEngineMotionRetargetChains } from "./IAutoMovieEngineMotionRetargetChains";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { prepareChainFitWorkspace } from "./internal/prepareChainFitWorkspace";
import { prepareSolveChainFit } from "./internal/solveChainFit";

/** Public operations for Auto Movie Engine Motion Retargeting. */
export namespace AutoMovieEngineMotionRetargeting {
  /**
   * Correct a root-scaled retarget clip at its existing authored key times
   * using each source frame's foot/declared hand contact mapped by rootScale.
   * Source slides persist; ROM-limited residuals above tolerance*rootScale are
   * collector warnings, while ground callback exceptions propagate. Inputs have
   * passed retarget admission and parallel source/target key times agree.
   *
   * @param props The rigs and their tables, the scale, the source floor, the
   *   contact policy and the collector.
   * @returns The correction of one source clip's root-scaled retarget.
   */
  export function preparePreserveRetargetContacts(
    props: Omit<
      IAutoMoviePreserveRetargetContacts.IProps,
      "sourceMotion" | "retargeted"
    >,
  ): (
    clip: Pick<
      IAutoMoviePreserveRetargetContacts.IProps,
      "sourceMotion" | "retargeted"
    >,
  ) => IAutoMovieMotion {
    const contacts: IAutoMovieRetargetContactProps = props.contacts ?? {};
    const groundAt: (x: number, z: number) => number =
      AutoMovieEngineSpace.groundFunction(
        contacts.groundY ?? props.sourceFloor,
      );
    const tolerance: number = contacts.tolerance ?? DEFAULT_CONTACT_TOLERANCE;

    const sourceTopology: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(props.source);
    const targetTopology: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(props.target);

    // Only a chain both rigs actually resolve can carry a contact; a rig missing
    // an arm (or a hand contact declared against bones it does not have) is
    // skipped rather than half-solved.
    const windows: IAutoMovieContactWindow[] = [
      ...AutoMovieEngineHumanoidLegChains.map(
        (chain: IAutoMoviePlantChain): IAutoMovieContactWindow => ({
          chain,
          window: null,
        }),
      ),
      ...(contacts.hands ?? []).map(
        (hand: IAutoMovieRetargetHandContact): IAutoMovieContactWindow => ({
          chain: {
            effector: hand.hand,
            upper: hand.upper,
            lower: hand.lower,
          },
          window: { start: hand.start, end: hand.end },
        }),
      ),
    ].filter(({ chain }: IAutoMovieContactWindow): boolean =>
      [sourceTopology, targetTopology].every(
        (topology: IAutoMovieSkeletonTopology): boolean =>
          resolvableWindow(chain, topology),
      ),
    );
    if (windows.length === 0)
      return (
        clip: Pick<
          IAutoMoviePreserveRetargetContacts.IProps,
          "sourceMotion" | "retargeted"
        >,
      ): IAutoMovieMotion => clip.retargeted;

    // The windows' effectors, each solved on the chain its last window declares.
    const names: AutoMovieHumanoidBone[] = windows
      .map(
        ({ chain }: IAutoMovieContactWindow): AutoMovieHumanoidBone =>
          chain.effector,
      )
      .filter(
        (
          effector: AutoMovieHumanoidBone,
          index: number,
          list: AutoMovieHumanoidBone[],
        ): boolean => list.indexOf(effector) === index,
      );
    const effectors: IContactEffector[] = names.map(
      (effector: AutoMovieHumanoidBone): IContactEffector => ({
        effector,
        bone: AutoMovieEngineBoneIndex[effector],
        chain: windows.findLast(
          ({ chain }: IAutoMovieContactWindow): boolean =>
            chain.effector === effector,
        )!.chain,
      }),
    );
    const places: number[] = windows.map(
      ({ chain }: IAutoMovieContactWindow): number =>
        names.indexOf(chain.effector),
    );
    const resolveSource: (
      pose: IAutoMoviePose,
    ) => (IContactPoint | undefined)[] = prepareEffectors(
      props.source,
      sourceTopology,
      props.sourceJointAxes,
      props.sourceRestFrames,
      names,
    );
    const correctFrame: ReturnType<typeof prepareCorrectFrame> =
      prepareCorrectFrame({
        effectors,
        skeleton: props.target,
        topology: targetTopology,
        jointAxes: props.targetJointAxes,
        restFrames: props.targetRestFrames,
      });
    const budget: number = tolerance * props.rootScale;
    return (
      clip: Pick<
        IAutoMoviePreserveRetargetContacts.IProps,
        "sourceMotion" | "retargeted"
      >,
    ): IAutoMovieMotion => {
    const frames: IAutoMovieKeyframe[] = clip.retargeted.keyframes;
    const sourceResolved: (IContactPoint | undefined)[][] =
      clip.sourceMotion.keyframes.map(
        (kf: IAutoMovieKeyframe): (IContactPoint | undefined)[] =>
          resolveSource(kf.pose),
      );

    // Per-frame contact pins, already mapped into target space.
    const pins: IFramePin[][] = frames.map((): IFramePin[] => []);
    // Where each effector's pin stands in its frame's list, by the effector's
    // place.
    const pinAt: (number | undefined)[][] = frames.map(
      (): (number | undefined)[] => [],
    );
    for (const [index, { chain, window }] of windows.entries()) {
      const place: number = places[index]!;
      const { bone } = effectors[place]!;
      const mask: boolean[] =
        window === null
          ? AutoMovieEngineMotionPlanting.prepareContactMask({
              effector: chain.effector,
              groundAt,
              tolerance,
            })(sourceResolved)
          : frames.map(
              (kf: IAutoMovieKeyframe): boolean =>
                kf.time >= window.start && kf.time <= window.end,
            );
      mask.forEach((inContact: boolean, index: number): void => {
        if (inContact === false) return;
        const pinned: IFramePin[] = pins[index]!;
        const pin: IFramePin = {
          place,
          target: AutoMovieEngineVector3.scale(
            sourceResolved[index]![bone]!.worldPosition,
            props.rootScale,
          ),
        };
        const at: number | undefined = pinAt[index]![place];
        if (at === undefined) {
          pinAt[index]![place] = pinned.length;
          pinned.push(pin);
        } else pinned[at] = pin;
      });
    }

    // Each effector's worst frame, in the order the effectors are first solved.
    const worst: IWorstFrame[] = [];
    const worstAt: (number | undefined)[] = [];
    const keyframes: IAutoMovieKeyframe[] = [];
    for (const [index, keyframe] of frames.entries()) {
      const corrected: ICorrectedFrame = correctFrame({
        keyframe,
        pins: pins[index]!,
        referencePose: keyframes.at(-1)?.pose,
      });
      keyframes.push(corrected.keyframe);
      for (const { place, residual } of corrected.residuals) {
        const at: number | undefined = worstAt[place];
        if (at === undefined) {
          worstAt[place] = worst.length;
          worst.push({ place, residual, index });
        } else if (residual > worst[at]!.residual)
          worst[at] = { place, residual, index };
      }
    }

    for (const entry of worst) {
      const { effector } = effectors[entry.place]!;
      if (entry.residual > budget)
        props.collector.warn(
          "physics",
          `$input.motion.keyframes[${entry.index}].pose.joints["${effector}"]`,
          `${effector} could not hold its retargeted contact: the target rig's proportions leave it ${roundContact(entry.residual)} from the mapped source contact, beyond the ${roundContact(budget)} contact budget (residual slide is implausible, not impossible, retune the rig proportions or the contact tolerance)`,
          entry.residual,
          entry.residual - budget,
        );
    }

    return { ...clip.retargeted, keyframes };
    };
  }

  /**
   * Retarget an admitted clinical clip from one normalized rig to another,
   * scaling root translation by positive explicit scale or target/source rest
   * height and preserving root rotation. Source, rig/mapping and enabled
   * static-contact failures return null motion/characterization with located
   * validation; target-ROM failure also returns null. Dynamic ground callback
   * failures propagate, and contact residual warnings may accompany a
   * successful motion.
   */
  export function retargetHumanoidMotion(
    props: IAutoMovieHumanoidRetargetProps,
  ): IAutoMovieHumanoidRetargetResult {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const requiredBones: AutoMovieHumanoidBone[] = collectRequiredBones(props);

    const sourceValidation: IAutoMovieValidation =
      AutoMovieEngineMotionValidation.validateMotion({
        motion: props.motion,
        skeleton: props.source,
      });
    const sourceFindings: IAutoMovieConstraintViolation[] =
      sourceValidation.success
        ? (sourceValidation.warnings ?? [])
        : sourceValidation.violations;
    collector.items.push(
      ...sourceFindings.map(
        (
          violation: IAutoMovieConstraintViolation,
        ): IAutoMovieConstraintViolation => ({
          ...violation,
          path: violation.path.replace("$input", "$input.motion"),
        }),
      ),
    );

    const sourceAdmitted: boolean = validateSkeleton(
      "source",
      props.source,
      requiredBones,
      collector,
    );
    const targetAdmitted: boolean = validateSkeleton(
      "target",
      props.target,
      requiredBones,
      collector,
    );
    validateBinding(
      "sourceBinding",
      props.sourceBinding,
      requiredBones,
      collector,
    );
    validateBinding(
      "targetBinding",
      props.targetBinding,
      requiredBones,
      collector,
    );
    // Resolved once: the characterization, the contact pass's source FK, and the
    // contact pass's target FK must all read the clip through the same tables,
    // with each rig's declared bone axes over the host table.
    const sourceJointAxes: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
    > = AutoMovieEngineKinematics.skeletonJointAxes(
      props.source,
      props.sourceJointAxes ?? AutoMovieEngineHumanoidJointAxes,
    );
    const targetJointAxes: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
    > = AutoMovieEngineKinematics.skeletonJointAxes(
      props.target,
      props.targetJointAxes ?? AutoMovieEngineHumanoidJointAxes,
    );
    validateAxes(
      "sourceJointAxes",
      props.sourceJointAxes ?? AutoMovieEngineHumanoidJointAxes,
      collector,
    );
    validateAxes(
      "targetJointAxes",
      props.targetJointAxes ?? AutoMovieEngineHumanoidJointAxes,
      collector,
    );
    AutoMovieEngineMotionRetargeting.validateRetargetContacts(
      props.contacts,
      props.motion.duration,
      collector,
    );

    const sourceSpan: IRetargetHumanoidMotionSourceSpan | null = sourceAdmitted
      ? restVerticalSpan(props.source)
      : null;
    const targetSpan: IRetargetHumanoidMotionTargetSpan | null = targetAdmitted
      ? restVerticalSpan(props.target)
      : null;
    // A skeleton that was not admitted has no rest height to scale by.
    const sourceHeight: number | null = sourceSpan?.height ?? null;
    const targetHeight: number | null = targetSpan?.height ?? null;
    if (sourceHeight === null || sourceHeight <= RETARGET_EPSILON)
      collector.push(
        "range",
        "$input.source.scale",
        "source skeleton rest height must be > 0 to derive root scale",
        sourceHeight,
      );
    if (targetHeight === null || targetHeight <= RETARGET_EPSILON)
      collector.push(
        "range",
        "$input.target.scale",
        "target skeleton rest height must be > 0 to derive root scale",
        targetHeight,
      );

    const rootScale: number =
      props.rootScale ??
      (sourceHeight !== null &&
      targetHeight !== null &&
      sourceHeight > RETARGET_EPSILON
        ? targetHeight / sourceHeight
        : 0);
    if (rootScale <= 0)
      collector.push(
        "range",
        "$input.rootScale",
        "rootScale must be > 0",
        props.rootScale ?? rootScale,
      );

    if (
      collector.items.length > 0 ||
      sourceHeight === null ||
      targetHeight === null
    )
      return {
        validation: collector.toValidation(),
        motion: null,
        characterization: null,
      };

    const sourceRestFrames: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
    > = props.sourceRestFrames ?? AutoMovieEngineHumanoidRestFrame;
    const targetRestFrames: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
    > = props.targetRestFrames ?? AutoMovieEngineHumanoidRestFrame;

    const source: IAutoMovieHumanoidRigCharacterization = characterizeRig({
      skeleton: props.source,
      binding: props.sourceBinding,
      height: sourceHeight,
      jointAxes: sourceJointAxes,
      restFrames: sourceRestFrames,
    });
    const target: IAutoMovieHumanoidRigCharacterization = characterizeRig({
      skeleton: props.target,
      binding: props.targetBinding,
      height: targetHeight,
      jointAxes: targetJointAxes,
      restFrames: targetRestFrames,
    });
    const scaled: IAutoMovieMotion = retargetMotion(
      props.motion,
      props.target.id,
      rootScale,
      props.id,
    );

    const contactsEnabled: boolean = props.contacts?.enabled ?? true;
    const motion: IAutoMovieMotion = contactsEnabled
      ? AutoMovieEngineMotionRetargeting.preparePreserveRetargetContacts({
          source: props.source,
          target: props.target,
          rootScale,
          sourceFloor: sourceSpan!.floor,
          sourceJointAxes,
          sourceRestFrames,
          targetJointAxes,
          targetRestFrames,
          contacts: props.contacts,
          collector,
        })({ sourceMotion: props.motion, retargeted: scaled })
      : scaled;

    const targetValidation: IAutoMovieValidation =
      AutoMovieEngineMotionValidation.validateMotion({
        motion,
        skeleton: props.target,
      });
    if (!targetValidation.success) {
      collector.items.push(...targetValidation.violations);
      return {
        validation: collector.toValidation(),
        motion: null,
        characterization: null,
      };
    }

    return {
      validation: collector.toValidation(),
      motion,
      characterization: {
        source,
        target,
        rootScale,
        facing: "preserve-authored",
        romPolicy: "target-override-then-default-humanoid",
        contactPolicy: contactsEnabled
          ? "pin-source-contacts"
          : "carry-joint-angles",
        requiredBones,
      },
    };
  }

  /**
   * Append field-located errors for an enabled retarget contact policy before
   * source FK or IK. Disabled contact preservation ignores its unused numeric
   * policy; ground callback results are validated only when sampled.
   */
  export function validateRetargetContacts(
    contacts: IAutoMovieRetargetContactProps | undefined,
    duration: number,
    collector: IAutoMovieViolationAppendRangeSink,
  ): void {
    if (contacts === undefined || contacts.enabled === false) return;
    if (contacts.tolerance !== undefined)
      collector.range(
        "$input.contacts.tolerance",
        contacts.tolerance,
        0,
        Infinity,
        "contact tolerance",
      );
    (contacts.hands ?? []).forEach(
      (hand: IAutoMovieRetargetHandContact, index: number): void => {
        const base: string = `$input.contacts.hands[${index}]`;
        collector.range(
          `${base}.start`,
          hand.start,
          0,
          duration,
          "hand contact start",
        );
        collector.range(`${base}.end`, hand.end, 0, duration, "hand contact end");
        if (hand.end < hand.start)
          collector.push(
            "temporal",
            `${base}.end`,
            "hand contact end must be at or after start",
            hand.end,
          );
      },
    );
  }

  /**
   * Carries a motion between any two skeletons by naming the chains they share.
   *
   * Use it for an animal, a monster or a machine. For two humanoids use
   * `retargetHumanoidMotion`. Split the root's travel first with
   * `AutoMovieEngineMotionClip.extractRoot` where it is wanted apart.
   *
   * Skill and seed change nothing here.
   *
   * Follows the operation stack of Unreal's IK Retargeter, from its
   * documentation, and ozz-animation 744eb9d, MIT, for the limbs. No open
   * source retargets by chains.
   *
   * @param props The skeletons, chains, operations and source motion.
   * @returns The target's motion, or a refusal: `bones` (axis `source[i]` or
   *   `target[i]`) unknown or before its parent: fix the order; `chains` (axis
   *   `chains[i]`) with an unknown bone: fix it; `operations` (axis
   *   `operations`) for none: give one; `reach` (axis `chains[i]`) of no
   *   length: choose other bones.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function retargetChains(
    props: IAutoMovieEngineMotionRetargetChains.IProps,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieEngineMotionRetargetChains.IPrepared>
    | IAutoMovieEngineRefusal<IAutoMovieEngineMotionRetargetChains.RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionRetargeting.retargetChains", [
      props,
    ]);
  }
}

/*
 * Only the actual FK position is observed by contact classification/correction.
 */
type IContactPoint = Pick<IAutoMovieResolvedBone, "worldPosition">;

/*
 * Contact tolerance above the source ground counted as a planted contact.
 */
const DEFAULT_CONTACT_TOLERANCE: number = 0.02;

/*
 * Target model-unit drift at or below this absolute threshold skips another
 * fit. Binary64 scaling and FK need not commute exactly, so this is a numerical
 * no-op policy rather than a zero-residual or scale-relative error proof.
 */
const NOOP_EPSILON: number = 1e-9;

/*
 * A chain plus the frames on which its contact must be preserved.
 */
interface IAutoMovieContactWindow {
  chain: IAutoMoviePlantChain;

  /*
   * `null` detects stance against the ground; a span declares it.
   */
  window: IAutoMovieContactWindow.IWindow | null;
}

/*
 * Named shapes of `IAutoMovieContactWindow`.
 */
namespace IAutoMovieContactWindow {
  /*
   * A declared contact span, source seconds.
   */
  export interface IWindow {
    start: number;
    end: number;
  }
}

/*
 * Every bone of the chain resolves on the rig's FK walk.
 */
function resolvableWindow(
  chain: IAutoMoviePlantChain,
  topology: IAutoMovieSkeletonTopology,
): boolean {
  return [chain.effector, chain.upper, chain.lower].every(
    (bone: AutoMovieHumanoidBone): boolean =>
      topology.reachableBones.includes(bone),
  );
}

/*
 * Prepare the correction of keyframes on one rig.
 * Returns: The re-solve of one keyframe's pinned limbs, with each effector's
 * residual. A limb already on its pin, or one whose chain is geometrically
 * degenerate, is left exactly as authored.
 */
function prepareCorrectFrame(
  fixed: ICorrectFrameFixed,
): (moment: ICorrectFrameMoment) => ICorrectedFrame {
  const { effectors, skeleton, topology, jointAxes, restFrames } = fixed;
  const resolve: (pose: IAutoMoviePose) => (IContactPoint | undefined)[] =
    prepareEffectors(
      skeleton,
      topology,
      jointAxes,
      restFrames,
      effectors.map(
        ({ effector }: IContactEffector): AutoMovieHumanoidBone => effector,
      ),
    );
  return (moment: ICorrectFrameMoment): ICorrectedFrame => {
    const { keyframe, pins } = moment;
    if (pins.length === 0) return { keyframe, residuals: [] };

    let pose: IAutoMoviePose = keyframe.pose;
    let resolved: (IContactPoint | undefined)[] = resolve(pose);
    for (const { place, target } of pins) {
      const { bone, chain }: IContactEffector = effectors[place]!;
      const current: IAutoMovieVector3 = resolved[bone]!.worldPosition;
      if (AutoMovieEngineVector3.distance(current, target) <= NOOP_EPSILON)
        continue;
      const fitted: IAutoMoviePose = prepareSolveChainFit(
        prepareChainFitWorkspace(
          {
            skeleton,
            pose,
            chain,
            topology,
            jointAxes,
            restFrames,
            referencePose: moment.referencePose,
          },
          undefined,
        ),
      )(target).pose;
      if (fitted === pose) continue;
      pose = fitted;
      resolved = resolve(pose);
    }

    return {
      keyframe: pose === keyframe.pose ? keyframe : { ...keyframe, pose },
      residuals: pins.map(
        ({ place, target }: IFramePin): IEffectorResidual => ({
          place,
          residual: AutoMovieEngineVector3.distance(
            resolved[effectors[place]!.bone]!.worldPosition,
            target,
          ),
        }),
      ),
    };
  };
}

/*
 * Preserve complete raw admission, retaining only the owned positions this
 * contact pass reads.
 * Returns: The reader of the requested bones' positions at a pose, by bone index.
 */
function prepareEffectors(
  skeleton: IAutoMovieSkeleton,
  topology: IAutoMovieSkeletonTopology,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  frames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  requested: readonly AutoMovieHumanoidBone[],
): (pose: IAutoMoviePose) => (IContactPoint | undefined)[] {
  const resolvePose: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] =
    AutoMovieEngineKinematics.prepareResolvePose(
      skeleton,
      axes,
      frames,
      topology,
    );
  // The requested bones, by their indices.
  const wanted: boolean[] = [];
  for (const bone of requested) wanted[AutoMovieEngineBoneIndex[bone]] = true;
  return (pose: IAutoMoviePose): (IContactPoint | undefined)[] => {
    const points: (IContactPoint | undefined)[] = [];
    for (const bone of resolvePose(pose)) {
      const index: number = AutoMovieEngineBoneIndex[bone.bone];
      if (wanted[index] === true)
        points[index] = { worldPosition: bone.worldPosition };
    }
    return points;
  };
}

/*
 * Six-decimal rounding so a warning message stays readable and stable.
 */
function roundContact(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

/*
 * A contact's effector, its bone index and the chain that solves it.
 */
interface IContactEffector {
  effector: AutoMovieHumanoidBone;
  bone: number;
  chain: IAutoMoviePlantChain;
}

/*
 * One pin of a frame: the effector's place and where it stays.
 */
interface IFramePin {
  place: number;
  target: IAutoMovieVector3;
}

/*
 * How far an effector of a corrected frame stays from its pin.
 */
interface IEffectorResidual {
  place: number;
  residual: number;
}

/*
 * An effector's worst frame.
 */
interface IWorstFrame extends IEffectorResidual {
  index: number;
}

/*
 * A frame as it is corrected, with its pinned effectors' residuals.
 */
interface ICorrectedFrame {
  keyframe: IAutoMovieKeyframe;
  residuals: IEffectorResidual[];
}

interface ICorrectFrameFixed {
  effectors: readonly IContactEffector[];

  /*
   * Rig whose unchanged topology and ROM constrain correction.
   */
  skeleton: IAutoMovieSkeleton;
  topology: IAutoMovieSkeletonTopology;
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
}

interface ICorrectFrameMoment {
  keyframe: IAutoMovieKeyframe;

  /*
   * The frame's pins, in the order their windows pin them.
   */
  pins: readonly IFramePin[];
  referencePose: IAutoMoviePose | undefined;
}

const RETARGET_EPSILON: number = 1e-6;

function collectRequiredBones(
  props: IAutoMovieHumanoidRetargetProps,
): AutoMovieHumanoidBone[] {
  return AutoMovieEngineBoneNames.filter(
    (bone: AutoMovieHumanoidBone): boolean =>
      bone === "hips" ||
      props.motion.keyframes.some((kf: IAutoMovieKeyframe): boolean =>
        kf.pose.joints.some((joint): boolean => joint.bone === bone),
      ) ||
      (props.requiredBones?.includes(bone) ?? false),
  ).sort(AutoMovieEngineText.compareCodeUnits);
}

function validateSkeleton(
  label: string,
  skeleton: IAutoMovieSkeleton,
  requiredBones: readonly AutoMovieHumanoidBone[],
  collector: IAutoMovieViolationCollector,
): boolean {
  const previousFindings: number = collector.items.length;
  const path: string = `$input.${label}`;
  const names: readonly (AutoMovieHumanoidBone | null)[] = skeleton.bones.map(
    (bone: IAutoMovieBone): IAutoMovieBone["bone"] => bone.bone,
  );
  function placeOf(name: AutoMovieHumanoidBone): number {
    return names.lastIndexOf(name);
  }

  skeleton.bones.forEach((bone: IAutoMovieBone, i: number): void => {
    const bonePath: string = `${path}.bones[${i}]`;
    if (
      skeleton.bones
        .slice(0, i)
        .some((earlier: IAutoMovieBone): boolean => earlier.bone === bone.bone)
    )
      collector.push(
        "type",
        `${bonePath}.bone`,
        `bone "${bone.bone}" appears more than once in the ${label} skeleton`,
        bone.bone,
      );

    if (bone.axes !== undefined)
      for (const issue of AutoMovieEngineKinematics.validateJointAxesBasis(
        bone.axes,
        `${bonePath}.axes`,
      ))
        collector.push("range", issue.path, issue.expected, issue.value);
    AutoMovieEngineValidation.validateTransformScalars({
      transform: bone.rest,
      path: `${bonePath}.rest`,
      label: `${label} bone rest transform`,
      collector,
    });
  });

  for (const bone of skeleton.bones)
    if (bone.parent !== null && placeOf(bone.parent) < 0)
      collector.push(
        "type",
        `${path}.bones[${placeOf(bone.bone)}].parent`,
        `parent bone "${bone.parent}" must be present in the ${label} skeleton`,
        bone.parent,
      );

  for (const bone of requiredBones)
    if (placeOf(bone) < 0)
      collector.push(
        "type",
        `${path}.bones["${bone}"]`,
        `required bone "${bone}" is missing from the ${label} skeleton`,
        bone,
      );
  return collector.items.length === previousFindings;
}

function validateBinding(
  label: "sourceBinding" | "targetBinding",
  binding: IAutoMovieProfileBinding | undefined,
  requiredBones: readonly AutoMovieHumanoidBone[],
  collector: IAutoMovieViolationCollector,
): void {
  if (binding === undefined) return;
  for (const bone of requiredBones) {
    const mapped: string | undefined = binding.boneMap[bone];
    if (mapped === undefined)
      collector.push(
        "type",
        `$input.${label}.boneMap.${bone}`,
        `binding must map required humanoid bone "${bone}" to a concrete node id`,
        mapped,
      );
  }
}

function validateAxes(
  label: "sourceJointAxes" | "targetJointAxes",
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  collector: IAutoMovieViolationCollector,
): void {
  for (const [bone, table] of Object.entries(axes) as [
    AutoMovieHumanoidBone,
    IAutoMovieJointAxes,
  ][])
    for (const issue of AutoMovieEngineKinematics.validateJointAxesBasis(
      table,
      `$input.${label}.${bone}`,
    ))
      collector.push("range", issue.path, issue.expected, issue.value);
}

/*
 * The rig's rest-pose vertical extent: `height` drives the root-motion scale,
 * `floor` is the world Y its lowest bone sits at, the ground plane the contact
 * pass judges stance against, so a rig authored with its feet above the origin
 * is still detected as standing on something.
 */
function restVerticalSpan(
  skeleton: IAutoMovieSkeleton,
): IRestVerticalSpanResult {
  const resolved: IAutoMovieResolvedBone[] =
    AutoMovieEngineKinematics.prepareResolvePose(skeleton)({
      skeleton: skeleton.id,
      root: null,
      joints: [],
    });
  if (resolved.length === 0) return { floor: 0, height: 0 };
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  for (const bone of resolved) {
    minY = Math.min(minY, bone.worldPosition.y);
    maxY = Math.max(maxY, bone.worldPosition.y);
  }
  return { floor: minY, height: maxY - minY };
}

function characterizeRig(
  props: ICharacterizeRigProps,
): IAutoMovieHumanoidRigCharacterization {
  const slots: AutoMovieHumanoidBone[] = props.skeleton.bones.map(
    (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
  );
  const boneMap: Partial<Record<AutoMovieHumanoidBone, string>> = {};
  const jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    {};
  const restFrames: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
  > = {};

  for (const slot of slots) {
    boneMap[slot] = props.binding?.boneMap[slot] ?? slot;
    if (props.jointAxes[slot] !== undefined)
      jointAxes[slot] = props.jointAxes[slot];
    if (props.restFrames[slot] !== undefined)
      restFrames[slot] = props.restFrames[slot];
  }

  return {
    skeleton: props.skeleton.id,
    boneMap,
    height: props.height,
    jointAxes,
    restFrames,
  };
}

function retargetMotion(
  motion: IAutoMovieMotion,
  targetSkeleton: string,
  rootScale: number,
  id: string | undefined,
): IAutoMovieMotion {
  return {
    ...motion,
    id: id ?? `${motion.id}:to:${targetSkeleton}`,
    skeleton: targetSkeleton,
    keyframes: motion.keyframes.map(
      (kf: IAutoMovieKeyframe): IAutoMovieKeyframe => ({
        ...kf,
        pose: {
          ...kf.pose,
          skeleton: targetSkeleton,
          root:
            kf.pose.root === null
              ? null
              : {
                  ...kf.pose.root,
                  translation: {
                    x: kf.pose.root.translation.x * rootScale,
                    y: kf.pose.root.translation.y * rootScale,
                    z: kf.pose.root.translation.z * rootScale,
                  },
                },
        },
      }),
    ),
  };
}

interface IRetargetHumanoidMotionSourceSpan {
  floor: number;
  height: number;
}

interface IRetargetHumanoidMotionTargetSpan {
  floor: number;
  height: number;
}

interface IRestVerticalSpanResult {
  floor: number;
  height: number;
}

interface ICharacterizeRigProps {
  /*
   * Rig whose unchanged topology and ROM constrain correction.
   */
  skeleton: IAutoMovieSkeleton;
  binding: IAutoMovieProfileBinding | undefined;
  height: number;
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
}
