import type { IAutoMovieJointCoupling } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareInterpolateCoupling } from "./prepareInterpolateCoupling";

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
      travel((leader - dead) * AutoMovieEngineQuaternion.DEG2RAD);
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

/**
 * A crank-slider's slider, metres from its farthest place, with the crank
 * turned `turn` radians past its dead centre; r is the crank's throw, l the
 * rod's length and e the slider line's offset from the crank's axis.
 *
 * The slider's pin lies where the rod reaches the slider's line from the
 * crank pin, so with the crank at φ from that line it sits at
 * `x(φ) = r cos φ + sqrt(l² − (r sin φ − e)²)` (MuJoCo da8449a,
 * `model/slider_crank/slider_crank.xml`, Apache-2.0, closes this loop by its
 * equality constraint). It is farthest, `sqrt((l + r)² − e²)`, where crank and
 * rod are collinear, at φ0 = asin(e / (l + r)), the dead centre.
 */
function prepareCrankSliderTravel(
  r: number,
  l: number,
  e: number,
): (turn: number) => number {
  const dead: number = Math.asin(e / (l + r));
  const far: number = Math.sqrt((l + r) * (l + r) - e * e);
  return (turn: number): number => {
    const phi: number = turn + dead;
    const lift: number = r * Math.sin(phi) - e;
    return r * Math.cos(phi) + Math.sqrt(l * l - lift * lift) - far;
  };
}
