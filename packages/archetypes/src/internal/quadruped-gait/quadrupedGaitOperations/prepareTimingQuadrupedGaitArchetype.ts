import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieGaitTable } from "@automovie/interface";
import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";

/** Bind an admitted gait table and height to read stride timing by speed. */
export function prepareTimingQuadrupedGaitArchetype(
  species: AutoMovieArchetypeQuadrupedGait.ClockSource,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
  tempo: number = 0,
  withers: number = species.table.reference,
): (speed: number) => AutoMovieArchetypeQuadrupedGait.ITiming {
  /*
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
  const rows: readonly IAutoMovieGaitTable.IRow[] = AutoMovieArchetypeQuadrupedGait.of(species, gait).rows;
  const by: number = AutoMovieArchetypeQuadrupedGait.scale(species, withers);
  const lowest: number = rows[0]!.speed;
  const highest: number = rows[rows.length - 1]!.speed;
  const minimum: number = lowest * by;
  const maximum: number = highest * by;
  const bracket = AutoMovieEngineKeyframeSearch.prepareSegment(
    rows.length,
    (index) => rows[index]!.speed,
    "previous",
  );
  const single: boolean = rows.length === 1;
  const contacts: IContactRow[] = rows.map(
    (row: IAutoMovieGaitTable.IRow): IContactRow => ({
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
  const segments = (single ? contacts : contacts.slice(0, -1)).map(
    (low: IContactRow, index: number): ((similar: number) => AutoMovieArchetypeQuadrupedGait.ITiming) => {
      const high: IContactRow = single ? low : contacts[index + 1]!;
      const span: number = high.speed - low.speed;
      const deviationOf = prepareBlend(low.deviation, high.deviation);
      const strideOf = prepareBlend(low.stride, high.stride);
      const stanceOf = prepareBlend(low.fore, high.fore);
      const hindOf =
        low.separateHind || high.separateHind
          ? prepareBlend(low.hind, high.hind)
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

interface IContactRow {
  speed: number;
  stride: number;
  deviation: number;
  fore: number;
  hind: number;
  separateHind: boolean;
}

function prepareBlend(from: number, to: number): (share: number) => number {
  const span: number = to - from;
  return (share) => from + span * share;
}
