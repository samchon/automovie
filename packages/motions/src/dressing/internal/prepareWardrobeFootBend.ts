import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareMotionIntervalProgress } from "../../compose/internal/motionIntervalProgress";
import { prepareHumanBendTrunk } from "../../compose/internal/prepareHumanBendTrunk";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/** Bind the footwear grip's elbow poles on the three poses of the moving foot. */
export function prepareWardrobeFootBend({
  approach,
  opening,
  clear,
  transition,
  heldWrist,
  remove,
  worn,
  hover,
  passing,
  solve,
}: IWardrobeFootBend): (
  time: number,
  posture: IAutoMovieMotionHumanPosture,
  wrist: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieVector3 {
  const start: number = remove ? approach : opening;
  const end: number = remove ? opening : clear;
  const approachPole = prepareMotionIntervalProgress(start, transition);
  const departurePole = prepareMotionIntervalProgress(transition, end);
  let hovered: IWristBend | undefined;
  let pin: ((second: number) => IAutoMovieVector3) | undefined;
  return (time, posture, wrist): IAutoMovieVector3 => {
    if (time < approach || clear < time) return solve({ posture, ...wrist });
    if (start <= time && time <= end) return (pin ??= preparePin())(time);
    // Every wrist on the slide shares the hovered foot's obstacle profile.
    return (hovered ??= hover())(wrist);
  };

  function preparePin(): (second: number) => IAutoMovieVector3 {
    const above: IAutoMovieVector3 = (hovered ??= hover())(heldWrist);
    const middle: IAutoMovieVector3 = passing(heldWrist);
    const seated: IAutoMovieVector3 = worn(heldWrist);
    const from: IAutoMovieVector3 = remove ? seated : above;
    const to: IAutoMovieVector3 = remove ? above : seated;
    const approachBend = AutoMovieEngineVector3.prepareLerp(from, middle);
    const departureBend = AutoMovieEngineVector3.prepareLerp(middle, to);
    // The track is a pole guide. The arm planner still admits the actual
    // fitted hand, joint range, clearance and motion over the whole interval.
    return (second): IAutoMovieVector3 => {
      if (second === start) return { ...from };
      if (second === transition) return { ...middle };
      if (second === end) return { ...to };
      return second < transition
        ? approachBend(approachPole(second))
        : departureBend(departurePole(second));
    };
  }
}

export namespace prepareWardrobeFootBend {
  /** Solve the leg goals before binding the obstacle profile for the wrist. */
  export function placed(
    body: IAutoMovieMotionHumanBody,
    hand: AutoMovieHumanSide,
  ): (posture: IAutoMovieMotionHumanPosture) => IWristBend {
    const support = prepareSupport(body);
    const bend = AutoMovieMotionHumanBend.prepareSolveAt({
      body,
      side: hand,
      fallback: "hang",
    });
    return (posture): IWristBend =>
      bend({ posture, trunk: support(posture) });
  }

  /** Read the posed leg profiles the wrist solver treats as obstacles. */
  export function prepareSupport(
    body: IAutoMovieMotionHumanBody,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanBend.ITrunk {
    const resolved = prepareResolveHumanPosture(body, [
      "leftUpperLeg",
      "leftLowerLeg",
      "leftFoot",
      "leftToes",
      "rightUpperLeg",
      "rightLowerLeg",
      "rightFoot",
      "rightToes",
    ]);
    const trunk = prepareHumanBendTrunk.placed(body);
    return (posture): IAutoMovieMotionHumanBend.ITrunk =>
      trunk(resolved(posture).pose);
  }
}

type IWristBend = (
  wrist: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieVector3;

interface IWardrobeFootBend {
  approach: number;
  opening: number;
  clear: number;
  transition: number;
  heldWrist: IAutoMovieMotionHumanHand.IWrist;
  remove: boolean;
  /** The fixed worn-foot reader. */
  worn: IWristBend;
  /** Bind the fixed hover used while the shoe slides. */
  hover: () => IWristBend;
  /** The pole at the transition between the heel and toe portions. */
  passing: IWristBend;
  solve: (
    moment: IAutoMovieMotionHumanHand.IWrist & {
      posture: IAutoMovieMotionHumanPosture;
    },
  ) => IAutoMovieVector3;
}
