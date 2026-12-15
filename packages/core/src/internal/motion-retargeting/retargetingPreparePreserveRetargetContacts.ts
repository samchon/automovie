import {
  AutoMovieHumanoidBone,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  type IAutoMoviePlantChain,
  type IAutoMoviePreserveRetargetContacts,
  type IAutoMovieRetargetContactProps,
  type IAutoMovieRetargetHandContact,
  type IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { AutoMovieCoreBoneIndex } from "../../kinematics/skeleton/AutoMovieCoreBoneIndex";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { AutoMovieCoreHumanoidLegChains } from "../../motion/retarget/AutoMovieCoreHumanoidLegChains";
import { AutoMovieCoreMotionPlanting } from "../../motion/retarget/AutoMovieCoreMotionPlanting";
import { AutoMovieCoreSpace } from "../../space/AutoMovieCoreSpace";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import type { ContactReaderLifetime } from "./ContactReaderLifetime";
import { DEFAULT_CONTACT_TOLERANCE } from "./DEFAULT_CONTACT_TOLERANCE";
import type { IAutoMovieContactWindow } from "./IAutoMovieContactWindow";
import type { IContactEffector } from "./IContactEffector";
import type { IContactSources } from "./IContactSources";
import type { ICorrectedFrame } from "./ICorrectedFrame";
import type { IFramePin } from "./IFramePin";
import type { IWorstFrame } from "./IWorstFrame";
import { prepareContactSources } from "./prepareContactSources";
import { prepareCorrectFrame } from "./prepareCorrectFrame";
import { prepareEffectors } from "./prepareEffectors";
import { resolvableWindow } from "./resolvableWindow";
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
  lifetime: ContactReaderLifetime = "rig",
): (
  clip: Pick<
    IAutoMoviePreserveRetargetContacts.IProps,
    "sourceMotion" | "retargeted"
  >,
) => IAutoMovieMotion {
  const contacts: IAutoMovieRetargetContactProps = props.contacts ?? {};
  const groundAt: (x: number, z: number) => number =
    AutoMovieCoreSpace.groundFunction(contacts.groundY ?? props.sourceFloor);
  const tolerance: number = contacts.tolerance ?? DEFAULT_CONTACT_TOLERANCE;

  const sourceTopology: IAutoMovieSkeletonTopology =
    indexSkeletonTopology(props.source);
  const targetTopology: IAutoMovieSkeletonTopology =
    indexSkeletonTopology(props.target);

  // Only a chain both rigs actually resolve can carry a contact; a rig missing
  // an arm (or a hand contact declared against bones it does not have) is
  // skipped rather than half-solved.
  const windows: IAutoMovieContactWindow[] = [
    ...AutoMovieCoreHumanoidLegChains.map(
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
  const chains: Map<AutoMovieHumanoidBone, IAutoMovieContactWindow["chain"]> =
    new Map();
  for (const { chain } of windows) chains.set(chain.effector, chain);
  const names: AutoMovieHumanoidBone[] = [...chains.keys()];
  const effectors: IContactEffector[] = names.map(
    (effector: AutoMovieHumanoidBone): IContactEffector => ({
      effector,
      bone: AutoMovieCoreBoneIndex[effector],
      chain: chains.get(effector)!,
    }),
  );
  const places: number[] = windows.map(
    ({ chain }: IAutoMovieContactWindow): number =>
      names.indexOf(chain.effector),
  );
  const resolveSource: ReturnType<typeof prepareContactSources> =
    prepareContactSources(
      windows,
      (requested: AutoMovieHumanoidBone[]): ReturnType<typeof prepareEffectors> =>
        prepareEffectors(
          props.source,
          sourceTopology,
          props.sourceJointAxes,
          props.sourceRestFrames,
          requested,
        ),
      lifetime,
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
    const { points, ranges }: IContactSources =
      resolveSource(clip.sourceMotion.keyframes);

    // Retain first pin order even when a later declaration repeats a bone.
    const pins: IFramePin[][] = frames.map((): IFramePin[] => []);
    const pinAt: (number | undefined)[][] = frames.map(
      (): (number | undefined)[] => [],
    );
    for (const [index, { chain }] of windows.entries()) {
      const place: number = places[index]!;
      const range: IContactSources["ranges"][number] = ranges[index] ?? null;
      if (range !== null) {
        for (let i: number = range[0]; i < range[1]; ++i) pin(i, place);
        continue;
      }
      const mask: boolean[] = AutoMovieCoreMotionPlanting.prepareContactMask({
        effector: chain.effector,
        groundAt,
        tolerance,
      })(points);
      for (let i: number = 0; i < mask.length; ++i)
        if (mask[i]) pin(i, place);
    }
    function pin(index: number, place: number): void {
      const pinned: IFramePin[] = pins[index]!;
      const bone: number = effectors[place]!.bone;
      const entry: IFramePin = {
        place,
        target: AutoMovieCoreVector3.scale(
          points[index]![bone]!.worldPosition,
          props.rootScale,
        ),
      };
      const at: number | undefined = pinAt[index]![place];
      if (at === undefined) {
        pinAt[index]![place] = pinned.length;
        pinned.push(entry);
      } else pinned[at] = entry;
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
