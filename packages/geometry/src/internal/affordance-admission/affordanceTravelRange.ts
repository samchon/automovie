import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceTravelRange,
} from "@automovie/interface";

import { REVERSIBLE } from "./REVERSIBLE";

/**
 * The travel range of an articulation affordance, in its kind's unit: degrees
 * for a `hinge`, `knob`, `crank` and `wheel`, metres for a `slider`,
 * `button`, `pedal` and `trigger`.
 *
 * A `hinge`, `knob`, `slider` or `wheel` runs from minus its `reverse` to
 * `travel`, a `crank` without `travel` has no limit, and every other kind runs
 * from 0 to `travel`, as `IAutoMovieAffordance.travel` and `reverse` state.
 * Without `reverse` a wheel turns as far to either side, and the least travel
 * of every other kind is 0, the one-way articulation. An articulation without
 * `travel` other than a crank does not move forward, so its greatest travel
 * is 0. The kind is not checked: the caller passes an articulation.
 *
 * @param affordance The articulation.
 * @returns The least and greatest travel; null for an end without a limit.
 */
export function affordanceTravelRange(
  affordance: Pick<IAutoMovieAffordance, "kind" | "travel" | "reverse">,
): IAutoMovieAffordanceTravelRange.IResult {
  const travel: number | null = affordance.travel ?? null;
  if (affordance.kind === "crank" && travel === null)
    return { minimum: null, maximum: null };
  const alike: number = affordance.kind === "wheel" ? (travel ?? 0) : 0;
  const back: number = REVERSIBLE.has(affordance.kind)
    ? (affordance.reverse ?? alike)
    : 0;
  return { minimum: 0 - back, maximum: travel ?? 0 };
}
