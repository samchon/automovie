import type { IAutoMovieJointCoupling } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { prepareCrankSliderTravel } from "./prepareCrankSliderTravel";
import { prepareInterpolateCoupling } from "./prepareInterpolateCoupling";

const DEG2RAD = AutoMovieGeometryQuaternion.DEG2RAD;

/**
 * Prepare a follower's value from its leader's: the ratio with its offset, or the
 * table's linear interpolation, holding the end points beyond the table.
 */
export function prepareApplyCoupling(
  coupling: IAutoMovieJointCoupling,
): (leader: number) => number {
  if (coupling.type === "ratio") {
    const offset: number = coupling.offset ?? 0;
    return (leader: number): number => coupling.ratio * leader + offset;
  }
  if (coupling.type === "crankSlider") {
    const travel: (turn: number) => number = prepareCrankSliderTravel(
      coupling.crank,
      coupling.rod,
      coupling.offset ?? 0,
    );
    const dead: number = coupling.dead ?? 0;
    return (leader: number): number =>
      travel((leader - dead) * DEG2RAD);
  }
  return prepareInterpolateCoupling(
    coupling.points.map(
      (p: IAutoMovieJointCoupling.IPoint): number => p.leader,
    ),
    coupling.points.map(
      (p: IAutoMovieJointCoupling.IPoint): number => p.follower,
    ),
  );
}
