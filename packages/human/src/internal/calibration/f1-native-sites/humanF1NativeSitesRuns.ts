import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanPathRunsJoints } from "../../kinematics/path-runs/humanPathRunsJoints";
import { humanPathRunsLength } from "../../kinematics/path-runs/humanPathRunsLength";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import type { AutoMovieHumanF1NativeSites } from "../../native-body/f1/AutoMovieHumanF1NativeSites";
import "../../native-body/f1/AutoMovieHumanF1Placing";

/**
 * The run ends of a person's four paths, mm. The trunk's path is straight, so its run ends are the projections of the pelvis's, the
 * thorax's and the head's frame origins on it, between 0 and its length; a limb's are its path's nearest approaches to its centres.
 */
export function humanF1NativeSitesRuns(
  input: AutoMovieHumanF1NativeSites.IInput,
): AutoMovieHumanF1NativeSites.ISites["runs"] {
  const { trunk, arm, hand, leg } = input.body;
  const trunkAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(trunk);
  const trunkLength: number = humanPathRunsLength(trunk.centres);
  const foot0: AutoMovieVector3Tuple = [
    ...trunkAxis.at(0).origin,
  ] as AutoMovieVector3Tuple;
  const tangent: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieGeometrySolidVector.sub(
      [...trunkAxis.at(trunkLength).origin] as AutoMovieVector3Tuple,
      foot0,
    ),
  );
  function origin(name: string): number {
    const found: IAutoMovieHumanSegmentFrame | undefined = input.frames.get(
      name,
    );
    if (found === undefined)
      throw new Error("native sites need the segment frame " + name);
    return AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(found.origin, foot0),
      tangent,
    );
  }
  return {
    trunk: [0, origin("pelvis"), origin("thorax"), origin("head"), trunkLength],
    arm: humanPathRunsJoints(arm.centres, arm.halves),
    hand: humanPathRunsJoints(hand.centres, hand.halves),
    leg: humanPathRunsJoints(leg.centres, leg.halves),
  };
}
