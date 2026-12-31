import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ICoordinateRule } from "./ICoordinateRule";
import type { IRelationCoordinates } from "./IRelationCoordinates";
import type { IRelationLack } from "./IRelationLack";
import type { IRigBox } from "./IRigBox";
import { boundCoordinates } from "./boundCoordinates";
import { refuseAsking } from "./refuseAsking";

/**
 * Take the range of each coordinate that follows no other one.
 *
 * A turn without a range goes around as often as all its followers need to be back at
 * their start, half before its rest value and half behind it. So nothing that the rig
 * can do is left out, and nothing comes twice but whole rounds. A coordinate with one
 * value is no parameter.
 *
 * @param ranges The range of every coordinate, narrowed by the request.
 * @param errors Receives each slide without a range.
 * @returns The box, or what is missing for one: the end of a slide, or a number of turns
 *   that brings all followers of a turn back.
 */
export function prepareRigBox(
  rig: IAutoMovieResolvedRig,
  coordinates: IRelationCoordinates,
  ranges: readonly IAutoMovieRigRange[],
  errors: StagedFinding[],
): IRigBox | IRelationLack {
  const still: Float64Array = Float64Array.from(
    rig.coordinates,
    ({ rest }) => rest,
  );
  const parameters: number[] = [];
  const domain: IRigBox["domain"][number][] = [];
  const endless: string[] = [];
  for (const coordinate of coordinates.free) {
    const { of, axis, unit, rest }: IAutoMovieResolvedCoordinate = rig.coordinates[coordinate]!;
    const { least, most } = ranges[coordinate]!;
    if (least === most) {
      still[coordinate] = least;
      continue;
    }
    parameters.push(coordinate);
    if (least > -Infinity && most < Infinity) {
      domain.push({ from: least, to: most });
      continue;
    }
    if (unit !== "deg") {
      endless.push(of);
      errors.push(refuseAsking(["within"], {
        kind: "missing", value: of, expected: `The least and the greatest value of "${of}"`,
        reason: `"${of}"${axis === null ? "" : ` slides along "${axis}"`} without an end, so what holds over all its values is not tested.`,
        fix: `State the range of "${of}", in the rig or in "within".`,
      }));
      continue;
    }
    const turns: number | null = turnsBack(coordinate);
    if (turns === null)
      return { untested: false, missing: `A number of turns of "${of}" up to ${TURNS} after which all that follows it is back.` };
    const around: number = 360 * turns;
    domain.push(
      least > -Infinity
        ? { from: least, to: least + around }
        : most < Infinity
          ? { from: most - around, to: most }
          : { from: rest - around / 2, to: rest + around / 2 },
    );
  }
  if (endless.length > 0)
    return { untested: true, missing: `The least and the greatest value of ${endless.map((name) => `"${name}"`).join(", ")}.` };
  const [low, high]: readonly [Float64Array, Float64Array] = [
    still.slice(),
    still.slice(),
  ];
  for (const [index, coordinate] of parameters.entries()) {
    low[coordinate] = domain[index]!.from;
    high[coordinate] = domain[index]!.to;
  }
  const steepest: readonly (readonly number[])[] = boundCoordinates(rig, coordinates.rules, low, high).map(
    ({ leaders }) => leaders.map((one) => one.steepest),
  );
  return { rig, coordinates, parameters, domain, ranges, still, steepest };

  /** The least number of full turns after which every follower is back, or has turned fully as well. */
  function turnsBack(leader: number): number | null {
    /**
     * How far each coordinate that moves goes on for one unit of the leader, 0 when it only goes to
     * and fro and `null` when it stops on the way.
     */
    const ratios: Map<number, number | null> = new Map([[leader, 1]]);
    /** Those that have to turn fully. */
    const whole: number[] = [];
    for (const rule of coordinates.rules) {
      const { coordinate, leaders, coupling } = rule;
      if (!leaders.some((one) => ratios.has(one))) continue;
      const ratio: number | null = goesOn(rule, ratios, whole);
      ratios.set(coordinate, ratio);
      // A crank brings its slide back with every full turn of its own.
      if (coupling.type === "rod") {
        const turned: number | null = ratios.get(coupling.leader)!;
        if (turned === null) return null;
        whole.push(turned);
      }
      const { unit, link } = rig.coordinates[coordinate]!;
      // A channel moves nothing. What stops on the way or slides on never comes back.
      if (link === -1) continue;
      if (ratio === null || (unit !== "deg" && ratio !== 0)) return null;
      whole.push(ratio);
    }
    for (let turns: number = 1; turns <= TURNS; ++turns)
      if (
        whole.every((ratio) => Math.abs(ratio * turns - Math.round(ratio * turns)) <= BACK)
      )
        return turns;
    return null;
  }

  /**
   * How far a follower goes on for one unit of the coordinate that turns without an end, `null`
   * when it stops on the way.
   *
   * @param whole Receives the rounds of each table that repeats.
   */
  function goesOn(
    { coordinate, leaders, coupling }: ICoordinateRule,
    ratios: ReadonlyMap<number, number | null>,
    whole: number[],
  ): number | null {
    /** What does not follow the leader rests. */
    const ratioOf = (one: number): number | null => {
      const ratio: number | null | undefined = ratios.get(one);
      return ratio === undefined ? 0 : ratio;
    };
    if (coupling.type === "rod") return 0;
    if (coupling.type === "table")
      return through(
        { rows: coupling.rows, repeats: coupling.repeats === true },
        ratioOf(coupling.leader),
      );
    if (coupling.type !== "sum")
      return leaders.every((one) => ratioOf(one) === 0) ? 0 : null;
    const { coordinates: terms, factors, tables, times } = coupling;
    let sum: number = 0;
    for (const [slot, term] of terms.entries()) {
      if (term === coordinate || factors[slot] === 0) continue;
      const own: number | null = ratioOf(term);
      const table: IAutoMovieResolvedRig.IRows | null = tables?.[slot] ?? null;
      const other: number = times?.[slot] ?? -1;
      const gain: number | null = table === null ? own : through(table, own);
      if (gain === null) return null;
      // What goes on is multiplied by a value that may be any.
      if (other >= 0 && (gain !== 0 || ratioOf(other) !== 0)) return null;
      sum += factors[slot]! * gain;
    }
    return -sum / factors[terms.indexOf(coordinate)]!;

    /** The way that a table goes on. Rows that end are left for good by what goes on. */
    function through(
      { rows, repeats }: IAutoMovieResolvedRig.IRows,
      ratio: number | null,
    ): number | null {
      if (ratio === 0) return 0;
      if (ratio === null || !repeats) return null;
      const last: number = rows.length - 2;
      const round: number = rows[last]! - rows[0]!;
      whole.push((360 * ratio) / round);
      return (ratio * (rows[last + 1]! - rows[1]!)) / round;
    }
  }
}
/** Greatest number of full turns of one coordinate over which its followers may come back. */
const TURNS: number = 64;

/** Turns by which a follower may miss its start and still counts as back, as rounding. */
const BACK: number = 1e-9;
