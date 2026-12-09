import {
  AutoMovieEngineMotionCatenary,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * A hooked trace or strap hanging between its two world ends at its fixed
 * length: straight once the ends are as far apart as the strap is long, and
 * hanging in the catenary of that length when they are closer, so the strap
 * conserves its arc length however the ends move and its sag grows
 * continuously as they close (`AutoMovieEngineMotionCatenary`, as
 * `standingLariatArchetype` lays a caught rope).
 * @param length The strap's length, metres; its taut chord.
 * @param count The points laid, ends included, at least two.
 * @returns The points in order, at equal arc distances along the strap.
 * @throws {AutoMovieArchetypeRefusal} When the catenary between the ends is
 *   not representable.
 */
export function prepareSlackEquineHarness(
  length: number,
  count: number,
): (from: IAutoMovieVector3, to: IAutoMovieVector3) => IAutoMovieVector3[] {
  return (from: IAutoMovieVector3, to: IAutoMovieVector3): IAutoMovieVector3[] => {
    const chord: number = AutoMovieEngineVector3.distance(from, to);
    if (chord >= length) {
      const line: (ratio: number) => IAutoMovieVector3 =
        AutoMovieEngineVector3.prepareLerp(from, to);
      return Array.from({ length: count }, (_: unknown, k: number) =>
        line(k / (count - 1)),
      );
    }
    const prepared = AutoMovieEngineMotionCatenary.prepare({ from, to, length });
    if (prepared.success === false)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: "horse",
        axis: "length",
        value: length,
        reason: "the trace's catenary between these ends is not representable",
        fix: prepared.fix,
      });
    const curve: AutoMovieEngineMotionCatenary.ICurve = prepared.value;
    return Array.from({ length: count }, (_: unknown, k: number) =>
      curve.point((k * length) / (count - 1)),
    );
  };
}
