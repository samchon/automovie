import { type IAutoMoviePreserveRetargetContacts, IAutoMovieMotion, type IAutoMovieRetargetContactProps, type IAutoMovieSkeletonTopology, type IAutoMoviePlantChain, type IAutoMovieRetargetHandContact, AutoMovieHumanoidBone, type IAutoMoviePose, IAutoMovieKeyframe } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";
import { AutoMovieEngineHumanoidLegChains } from "../../motion/AutoMovieEngineHumanoidLegChains";
import { AutoMovieEngineMotionPlanting } from "../../motion/AutoMovieEngineMotionPlanting";

import { DEFAULT_CONTACT_TOLERANCE } from "./DEFAULT_CONTACT_TOLERANCE";
import type { IAutoMovieContactWindow } from "./IAutoMovieContactWindow";
import { resolvableWindow } from "./resolvableWindow";
import type { IContactEffector } from "./IContactEffector";
import type { IContactPoint } from "./IContactPoint";
import { prepareEffectors } from "./prepareEffectors";
import { prepareCorrectFrame } from "./prepareCorrectFrame";
import type { IFramePin } from "./IFramePin";
import type { IWorstFrame } from "./IWorstFrame";
import type { ICorrectedFrame } from "./ICorrectedFrame";
import { roundContact } from "./roundContact";

/**
 * Correct a root-scaled retarget clip at its existing authored key times
 * using each source frame's foot/declared hand contact mapped by rootScale.
 * Source slides persist; ROM-limited residuals above tolerance*rootScale are
 * collector warnings, while ground callback exceptions propagate. Inputs have
 * passed retarget admission and parallel source/target key times agree.
 */
export function retargetingPreparePreserveRetargetContacts(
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
  const chains = new Map<AutoMovieHumanoidBone, IAutoMovieContactWindow["chain"]>();
  for (const { chain } of windows) chains.set(chain.effector, chain);
  const names = [...chains.keys()];
  const effectors: IContactEffector[] = names.map(
    (effector: AutoMovieHumanoidBone): IContactEffector => ({
      effector,
      bone: AutoMovieEngineBoneIndex[effector],
      chain: chains.get(effector)!,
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
