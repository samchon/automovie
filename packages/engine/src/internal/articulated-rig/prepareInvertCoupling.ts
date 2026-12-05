import type { IAutoMovieJointCoupling } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareInterpolateCoupling } from "./prepareInterpolateCoupling";

/**
 * Prepare the leader's value from a reversible follower's: the inverse ratio, or
 * the table read backward along its strictly monotone outputs.
 */
export function prepareInvertCoupling(
  coupling: IAutoMovieJointCoupling,
): (follower: number) => number {
  if (coupling.type === "ratio") {
    const offset: number = coupling.offset ?? 0;
    return (follower: number): number => (follower - offset) / coupling.ratio;
  }
  if (coupling.type === "crankSlider") {
    const turn: (slider: number) => number = prepareCrankSliderTurn(
      coupling.crank,
      coupling.rod,
      coupling.offset ?? 0,
    );
    const dead: number = coupling.dead ?? 0;
    return (follower: number): number =>
      turn(follower) / AutoMovieEngineQuaternion.DEG2RAD + dead;
  }
  const leaders: number[] = coupling.points.map(
    (p: IAutoMovieJointCoupling.IPoint): number => p.leader,
  );
  const followers: number[] = coupling.points.map(
    (p: IAutoMovieJointCoupling.IPoint): number => p.follower,
  );
  // A decreasing table reads as an increasing one with both columns reversed.
  return followers[0]! < followers[followers.length - 1]!
    ? prepareInterpolateCoupling(followers, leaders)
    : prepareInterpolateCoupling(
        [...followers].reverse(),
        [...leaders].reverse(),
      );
}

/**
 * A crank-slider's crank, radians past its dead centre, from its slider, on
 * the half turn from the farthest place to the nearest. The crank pin is where
 * the crank's circle about the axis meets the rod's circle about the slider's
 * pin S = (x, e): with d = |S| and α its angle,
 * cos(φ − α) = (r² + d² − l²) / (2 r d), and that half turn takes φ − α in
 * [0, π].
 */
function prepareCrankSliderTurn(
  r: number,
  l: number,
  e: number,
): (slider: number) => number {
  const far: number = Math.sqrt((l + r) * (l + r) - e * e);
  const near: number = Math.sqrt((l - r) * (l - r) - e * e) - far;
  const dead: number = Math.asin(e / (l + r));
  return (slider: number): number => {
    const x: number = slider + far;
    const d: number = Math.hypot(x, e);
    const cosine: number = (r * r + d * d - l * l) / (2 * r * d);
    // The rod constraint selects one root, as in MuJoCo da8449a's
    // engine_core_smooth.c slider-crank transmission. The positive root keeps
    // the pin ahead of the axis. Its distance d also fits the reflected pin.
    // Allow a few units of roundoff at the dead centres' cosine of ±1.
    if (x <= 0 || Math.abs(cosine) - 1 > 8 * Number.EPSILON)
      throw new RangeError(
        `Crank-slider value ${slider} lies outside its stroke [${near}, 0]`,
      );
    return (
      Math.atan2(e, x) + Math.acos(Math.min(1, Math.max(-1, cosine))) - dead
    );
  };
}
