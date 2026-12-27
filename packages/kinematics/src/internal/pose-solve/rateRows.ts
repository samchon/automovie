import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import { RANKED_LIMITS } from "../ranked-program/RANKED_LIMITS";
import { AT_BOUND } from "./AT_BOUND";
import { AT_LIMIT } from "./AT_LIMIT";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import type { IRateRow } from "./IRateRow";
import type { ISpeedRow } from "./ISpeedRow";
import { asksPlaceAlone } from "./asksPlaceAlone";
import { onlyArrives } from "./onlyArrives";
import { passesLine } from "./passesLine";
import { rowError } from "./rowError";
import { sharpnessOf } from "./sharpnessOf";

/**
 * State what the rates have to keep at a finished pose, by the ranks.
 *
 * A wish at its bound goes inward from there on, and before that it comes from within. One that presses
 * there stays. An unknown at the end of its range may go inward, and one that presses there stays. So does a
 * limit of several coordinates that is reached by a body that passes with one rate. A missed
 * scalar wish with vanishing projected slope asks no rate. A path gives one velocity vector:
 * its projection on the moving frame needs all three axes even where the place is out of reach.
 * A wanted speed counts at the rank of its statement, after all places of
 * that rank. A goal that asks for a place alone asks nothing of its rate. The bounds
 * that the caller has for the rates come after every wish.
 */
export function rateRows(
  problem: IPoseProblem,
  { rows, box }: Pick<IPoseState, "rows" | "box">,
  { rows: held, pressed, atLeast, atMost }: IPoseHold,
  speeds: readonly ISpeedRow[],
  direction?: Float64Array,
  rates: IPoseProblem["props"]["rates"] = problem.props.rates,
): readonly (readonly IRateRow[])[] {
  const { props, ranks, freedoms, bodies } = problem;
  const { staging } = props;
  const count: number = freedoms.length;
  const unit = (unknown: number): Float64Array => Float64Array.from(
    freedoms,
    (_: IPoseProblem.IFreedom, index: number): number => (index === unknown
      ? 1
      : 0),
  );
  const nameOf = (
    { statement, limit }: IPoseRow,
  ): IAutoMovieStagingOpponent | null =>
    (statement < 0
      ? limit
      : { type: "statement", statement: staging.statements[statement]!.address });
  const arrives: boolean = onlyArrives(props);
  const pressing: ReadonlySet<IPoseRow | null> = new Set(
    held.filter(({ presses }) => presses).map(({ row }) => row),
  );
  const asked: (readonly IRateRow[])[] = [[
    ...freedoms.map((_: IPoseProblem.IFreedom, unknown: number): IRateRow => {
      const side: number = pressed[unknown]!;
      // On arrival an increasing coordinate may meet its upper bound, and a decreasing one its lower.
      const [below, above] = [box.limits[unknown]!, box.limits[count + unknown]!];
      const behind = side === 0 && arrives ? [above, below] as const
        : [side > 0 ? above : below, side < 0 ? below : above] as const;
      return {
        change: unit(unknown), weight: 1, sharpness: 0, statement: -1, speed: null, behind,
        least: side !== 0 || (arrives ? atMost : atLeast)[unknown] === 1 ? 0 : -Infinity,
        most: side !== 0 || (arrives ? atLeast : atMost)[unknown] === 1 ? 0 : Infinity,
      };
    }),
    ...box.lines.filter(({ room }) => room <= AT_LIMIT).map((
      line,
    ): IRateRow => {
      const { terms, limit } = line;
      const passes: boolean = passesLine(problem, line);
      const change: Float64Array = new Float64Array(count);
      for (const [unknown, share] of terms)
        change[unknown] = change[unknown]! + share;
      return {
        change, least: passes || arrives ? 0 : -Infinity, most: arrives && !passes ? Infinity : 0,
        weight: 1, sharpness: 0, statement: -1, speed: null, behind: arrives ? [limit, null] : [null, limit],
      };
    }),
  ]];
  for (const [index, { phase, rank }] of ranks.entries()) {
    asked.push(
      rows[index]!.flatMap((row: IPoseRow): readonly IRateRow[] => {
        const { change, rate, drift, lower, upper, weight } = row;
        if (drift === null || asksPlaceAlone(problem, row, speeds)) return [];
        // At the last key of an axis the interpolator supplies a default
        // tangent. An actual request on that axis chooses it instead. Never
        // discard a stated zero, or a rate on an unrelated coordinate.
        if (row.key?.inferredRate && speeds.some((speed) =>
          change.some((share, column) => share !== 0 && speed.change[column] !== 0))) return [];
        if (Math.abs(rowError(row)) > 1) {
          const follows: boolean = lower === upper &&
            (row.part === "x" || row.part === "y" || row.part === "z") &&
            props.ways.some(({ statement }) => statement === row.statement);
          if (!follows) return [];
        }
        const wanted: number = rate - drift;
        const name: IAutoMovieStagingOpponent | null = nameOf(row);
        // A slide or shift perpendicular to a world axis can retain a
        // 1e-15..1e-28 projection from quaternion rounding. Zero such a
        // row so the ranked program cannot divide roundoff drift by it.
        const flatSlide: boolean =
          row.corner === undefined &&
          change.some((slope: number): boolean => slope !== 0) &&
          change.every((slope: number, column: number): boolean => {
            const { kind } = freedoms[column]!;
            return kind === "slide" || kind === "shift"
              ? Math.abs(slope) * row.tolerance <= RANKED_LIMITS.implied
              : slope === 0;
          });
        const own: Omit<IRateRow, "least" | "most"> = {
          change: flatSlide ? new Float64Array(count) : change,
          weight,
          sharpness: sharpnessOf(bodies, row.unit, row.tolerance),
          statement: row.statement,
          speed: null,
          behind: [name, name],
        };
        const fixed = lower === upper || pressing.has(row);
        const [isMost, isLeast]: readonly [boolean, boolean] = [upper <= AT_BOUND, lower >= -AT_BOUND];
        if (!fixed && !isMost && !isLeast) return [];
        const { corner } = row;
        if (corner) {
          // A rate through a kink has to satisfy both tangents. At a
          // single endpoint only the tangent on the occupied side counts.
          const sides = props.passing?.includes(corner.body) ? [true, false] : [arrives];
          return sides.map((left): IRateRow => {
            const turn = (rates: Float64Array): IRateRow => {
              const tangent = corner.tangent(rates, left);
              const target = rate - tangent.drift;
              return {
                ...own, change: tangent.change, turn, pinned: corner.columns,
                least: fixed || isMost === left ? target : -Infinity,
                most: fixed || isMost !== left ? target : Infinity,
              };
            };
            return turn(direction ?? new Float64Array(count));
          });
        }
        if (fixed) return [{ ...own, least: wanted, most: wanted }];
        // It leaves a bound inward, and it comes to one from within.
        return [isMost !== arrives
          ? { ...own, least: -Infinity, most: wanted }
          : { ...own, least: wanted, most: Infinity }];
      }),
    );
    if (phase !== 1) continue;
    asked.push(
      speeds.filter(({ speed }) => staging.statements[speed.statement]!.rank === rank).map(
        ({ speed, change, least, most, drift }): IRateRow => {
          const name: IAutoMovieStagingOpponent = {
            type: "statement",
            statement: staging.statements[speed.statement]!.address,
          };
          return {
            change: change.map((one: number): number => one / speed.tolerance),
            least: (least - drift) / speed.tolerance,
            most: (most - drift) / speed.tolerance,
            weight: 1,
            sharpness: sharpnessOf(
              bodies,
              speed.unit,
              staging.staging.tolerance[speed.unit === "deg/s" ? "angle" : "distance"],
              speed.tolerance,
            ),
            statement: -1,
            speed,
            behind: [name, name],
          };
        },
      ),
    );
  }
  if (rates !== null)
    asked.push(freedoms.map(({ scale }, unknown: number): IRateRow => ({
      change: unit(unknown), least: rates.least[unknown]! / scale, most: rates.most[unknown]! / scale, weight: 1, sharpness: 0, statement: -1, speed: null, behind: [null, null],
    })));
  return asked;
}
