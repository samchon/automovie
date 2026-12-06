import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";

import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { rangeQuadrupedGaitArchetype } from "../quadruped-gait/rangeQuadrupedGaitArchetype";

import type { AutoMovieArchetypeEquineCutting } from "../../animals/AutoMovieArchetypeEquineCutting";

/** Plan the horse's timed marks from the cow's. */
export function planEquineCuttingArchetype(
  species: AutoMovieArchetypeQuadruped.ISpecies,
  withers: number,
  cow: readonly AutoMovieArchetypeTrajectory.ISample[],
  cut: AutoMovieArchetypeEquineCutting.ICut,
): AutoMovieArchetypeTrajectory.ISample[] {
  if (cut.reaction <= 0 || cut.offset <= 0 || cow.length < 2)
    refuse(
      "cut",
      cut,
      "a positive reaction and offset, a herd line and at least two cow marks",
    );
  const side: number = Math.sign(cut.herd - cow[0]!.z);
  const fastest: number = Math.max(
    ...species.table.order.map(
      (gait: AutoMovieArchetypeQuadrupedGait.Gait): number =>
        rangeQuadrupedGaitArchetype(species, gait, withers).maximum,
    ),
  );
  let reversed: number = -Infinity;
  let heading: number = 0;
  const marks: AutoMovieArchetypeTrajectory.ISample[] = [];
  cow.forEach((mark: AutoMovieArchetypeTrajectory.ISample, k: number): void => {
    const z: number = mark.z + side * cut.offset;
    if (side * (cut.herd - z) < 0)
      refuse(
        "herd",
        mark.z,
        "the cow and the horse's offset to stay on the open side of the herd's line",
      );
    if (k > 0) {
      const before: AutoMovieArchetypeTrajectory.ISample = cow[k - 1]!;
      const span: number = mark.time - before.time;
      const travel: number = mark.x - before.x;
      const speed: number = Math.hypot(travel, mark.z - before.z) / span;
      if (speed > fastest)
        refuse(
          "speed",
          speed,
          `a mirrored speed at most the fastest gait's ${fastest} m/s`,
        );
      const direction: number = Math.sign(travel);
      if (direction !== 0 && heading !== 0 && direction !== heading) {
        if (before.time - reversed < cut.reaction)
          refuse(
            "reversal",
            before.time,
            `reversals at least the ${cut.reaction} s reaction apart`,
          );
        reversed = before.time;
      }
      if (direction !== 0) heading = direction;
    }
    marks.push({ ...mark, time: mark.time + cut.reaction, z });
  });
  return marks;

  /**
   * Refuse an unanswerable cut.
   */
  function refuse(axis: string, value: unknown, need: string): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: species.archetype,
      axis: `cutting ${axis}`,
      value,
      feasible: null,
      reason: `the cutting work needs ${need}`,
      fix: "Slow the cow, space its reversals or keep it off the herd's line.",
    });
  }
}
