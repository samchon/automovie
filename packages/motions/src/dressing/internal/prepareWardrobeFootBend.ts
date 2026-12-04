import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanBendTrunk } from "../../compose/internal/prepareHumanBendTrunk";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/** Read guidance from the laid elbow keys while the trajectory fits each pose. */
export function prepareWardrobeFootBend(
  keys: readonly IWardrobeFootBendKey[],
  transport: IAutoMovieVector3,
): (time: number) => IAutoMovieVector3 {
  const first: number = keys[0]!.time;
  const last: number = keys[keys.length - 1]!.time;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    keys.length,
    (index) => keys[index]!.time,
  );
  const intervals = keys.slice(1).map((key, index) => {
    const from: IWardrobeFootBendKey = keys[index]!;
    const lerp = AutoMovieEngineVector3.prepareLerp(from.bend, key.bend);
    const rate: number = 1 / (key.time - from.time);
    return (time: number): IAutoMovieVector3 =>
      lerp(share((time - from.time) * rate));
  });
  return (time): IAutoMovieVector3 => {
    if (time < first || last < time) return { ...transport };
    const before: number = after(time) - 1;
    const key: IWardrobeFootBendKey = keys[before]!;
    return time === key.time ? { ...key.bend } : intervals[before]!(time);
  };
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

interface IWardrobeFootBendKey {
  time: number;
  bend: IAutoMovieVector3;
}
