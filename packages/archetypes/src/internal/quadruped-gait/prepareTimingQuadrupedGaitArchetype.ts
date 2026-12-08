import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IQuadrupedTimingContactRow } from "./IQuadrupedTimingContactRow";
import { ofQuadrupedGaitArchetype } from "./ofQuadrupedGaitArchetype";
import { prepareBlendQuadrupedTiming } from "./prepareBlendQuadrupedTiming";
import { scaleQuadrupedGaitArchetype } from "./scaleQuadrupedGaitArchetype";

/** Bind an admitted gait table and height to read stride timing by speed. */
export function prepareTimingQuadrupedGaitArchetype(
  species: AutoMovieArchetypeQuadrupedGait.ClockSource,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
  tempo: number = 0,
  withers: number = species.table.reference,
): (speed: number) => AutoMovieArchetypeQuadrupedGait.ITiming {
  /**
   * Report a malformed timing coordinate with its dimensional range.
   */
  function refuse(
    axis: string,
    value: number,
    low: number,
    high: number | null,
    unit: string,
    reason: string,
  ): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: species.archetype,
      axis,
      value,
      feasible: { kind: "range", minimum: low, maximum: high, unit },
      reason,
      fix: `give a ${axis} inside its range`,
    });
  }
  if (withers <= 0)
    refuse("withers", withers, 0, null, "m", "a height is positive");
  if (tempo < -1 || tempo > 1)
    refuse(
      "tempo",
      tempo,
      -1,
      1,
      "",
      "tempo is a coordinate from -1 to 1 of the declared timing spread",
    );
  const rows: readonly IAutoMovieGaitTable.IRow[] = ofQuadrupedGaitArchetype(
    species,
    gait,
  ).rows;
  const by: number = scaleQuadrupedGaitArchetype(species, withers);
  const lowest: number = rows[0]!.speed;
  const highest: number = rows[rows.length - 1]!.speed;
  const minimum: number = lowest * by;
  const maximum: number = highest * by;
  const bracket: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareSegment(
    rows.length,
    (index: number): number => rows[index]!.speed,
    "previous",
  );
  const single: boolean = rows.length === 1;
  const contacts: IQuadrupedTimingContactRow[] = rows.map(
    (row: IAutoMovieGaitTable.IRow): IQuadrupedTimingContactRow => ({
      speed: row.speed,
      stride: row.stride,
      deviation: row.deviation,
      fore: row.stances?.fore ?? row.stance,
      hind: row.stances?.hind ?? row.hindStance ?? row.stance,
      separateHind:
        row.hindStance !== undefined ||
        row.stances?.fore !== undefined ||
        row.stances?.hind !== undefined,
    }),
  );
  const segments: ((similar: number) => AutoMovieArchetypeQuadrupedGait.ITiming)[] =
    (single ? contacts : contacts.slice(0, -1)).map(
      (
        low: IQuadrupedTimingContactRow,
        index: number,
      ): ((similar: number) => AutoMovieArchetypeQuadrupedGait.ITiming) => {
        const high: IQuadrupedTimingContactRow = single ? low : contacts[index + 1]!;
        const span: number = high.speed - low.speed;
        const deviationOf: (share: number) => number = prepareBlendQuadrupedTiming(
          low.deviation,
          high.deviation,
        );
        const strideOf: (share: number) => number = prepareBlendQuadrupedTiming(
          low.stride,
          high.stride,
        );
        const stanceOf: (share: number) => number = prepareBlendQuadrupedTiming(
          low.fore,
          high.fore,
        );
        const hindOf: ((share: number) => number) | undefined =
          low.separateHind || high.separateHind
            ? prepareBlendQuadrupedTiming(low.hind, high.hind)
            : undefined;
        return (similar: number): AutoMovieArchetypeQuadrupedGait.ITiming => {
          const share: number = single ? 0 : (similar - low.speed) / span;
          const deviation: number = deviationOf(share);
          const stride: number = strideOf(share);
          return {
            stride: (stride + tempo * deviation) * by,
            deviation: deviation * by,
            duty: stanceOf(share) / stride,
            ...(hindOf === undefined ? {} : { hindDuty: hindOf(share) / stride }),
          };
        };
      },
    );
  return (speed: number): AutoMovieArchetypeQuadrupedGait.ITiming => {
    if (speed < minimum || speed > maximum)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: species.archetype,
        axis: "speed",
        value: speed,
        feasible: { kind: "range", minimum, maximum, unit: "m/s" },
        reason: `a ${species.archetype} of ${withers} m has no declared ${gait} at ${speed} m/s`,
        fix: "choose a speed inside the gait's range, or another gait",
      });

    // Read the reference speed at the same Froude number, held inside the
    // rows against rounding at the ends.
    const similar: number = Math.max(lowest, Math.min(highest, speed / by));
    return segments[bracket(similar)]!(similar);
  };
}
