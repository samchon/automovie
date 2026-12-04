import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame, IAutoMovieViewAxis } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { ISites } from "./ISites";
import type { IInput } from "./IInput";

export function runs(input: IInput): ISites["runs"] {
  const { trunk, arm, hand, leg } = input.body;
  const trunkAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(
    trunk,
  );
  const trunkLength: number = AutoMovieHumanPathRuns.length(trunk.centres);
  const foot0: AutoMovieVector3Tuple = [
    ...trunkAxis.at(0).origin,
  ] as AutoMovieVector3Tuple;
  const tangent: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    AutoMovieHumanSegmentFrame.sub(
      [...trunkAxis.at(trunkLength).origin] as AutoMovieVector3Tuple,
      foot0,
    ),
  );
  function origin(name: string): number {
    const found: IAutoMovieHumanSegmentFrame | undefined = input.frames.get(
      name,
    );
    if (found === undefined) throw new Error("native sites need the segment frame " + name);
    return AutoMovieHumanSegmentFrame.dot(
      AutoMovieHumanSegmentFrame.sub(found.origin, foot0),
      tangent,
    );
  }
  return {
    trunk: [
      0,
      origin("pelvis"),
      origin("thorax"),
      origin("head"),
      trunkLength,
    ],
    arm: AutoMovieHumanPathRuns.joints(arm.centres, arm.halves),
    hand: AutoMovieHumanPathRuns.joints(hand.centres, hand.halves),
    leg: AutoMovieHumanPathRuns.joints(leg.centres, leg.halves),
  };
}
