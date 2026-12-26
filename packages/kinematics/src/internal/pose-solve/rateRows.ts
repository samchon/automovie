import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";

import { sameContent } from "../frame-reading/sameContent";
import { AT_BOUND } from "./AT_BOUND";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import type { IRateRow } from "./IRateRow";
import type { ISpeedRow } from "./ISpeedRow";
import { rowError } from "./rowError";
import { sharpnessOf } from "./sharpnessOf";

/** Room of a limit of several unknowns below which it is reached. */
const REACHED: number = 1e-6;

/** The directions of a frame whose rate a wanted speed states, by the name of the speed. */
const DIRECTIONS: Readonly<Record<string, readonly string[]>> = {
  "velocity.linear": ["x", "y", "z"],
  "velocity.angular": ["turnX", "turnY", "turnZ"],
};

/**
 * State what the rates have to keep at a finished pose, by the ranks.
 *
 * An unknown or a wish at its bound may go inward, and one that presses there stays. So does a
 * limit of several coordinates that is reached by a body that passes with one rate. A missed
 * scalar wish with vanishing projected slope asks no rate. A path gives one velocity vector:
 * its projection on the moving frame needs all three axes even where the place is out of reach.
 * A wanted speed counts at the rank of its statement, after all places of
 * that rank. Where a goal wants a speed, that speed says how its frame goes on and not the rate
 * of its held place, so the same directions of the same goal ask nothing beside it. The bounds
 * that the caller has for the rates come after every wish.
 */
export function rateRows(
  { props, ranks, freedoms, bodies }: IPoseProblem,
  { rows, box }: Pick<IPoseState, "rows" | "box">,
  { rows: held, pressed, atLeast, atMost }: IPoseHold,
  speeds: readonly ISpeedRow[],
): readonly (readonly IRateRow[])[] {
  const { staging, seconds, rates } = props;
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
  /** Whether a speed of the same goal, or another wished speed at a moment goal's frame, says already how this value goes on. */
  const spoken = ({ statement, part }: IPoseRow): boolean => {
    if (statement < 0 || part === null) return false;
    const resolved = staging.statements[statement]!;
    const isMomentGoal: boolean =
      resolved.statement.type === "goal" &&
      resolved.statement.aim.type === "frame" &&
      seconds[resolved.from] === seconds[resolved.to];
    const goalFrames: readonly IAutoMovieResolvedFrame[] = isMomentGoal
      ? resolved.frames.slice(0, 2)
      : [];
    const sameFrame = (frame: IAutoMovieResolvedFrame): boolean =>
      goalFrames.some((one) => sameContent(one, frame));
    return speeds.some(({ speed }) => {
      if (
        speed.statement === statement &&
        speed.part !== null &&
        DIRECTIONS[speed.part]?.includes(part) === true
      )
        return true;
      if (!isMomentGoal || !speed.wished) return false;
      if (speed.ask.type === "hold") {
        if (speed.part === null || !DIRECTIONS[speed.part]?.includes(part))
          return false;
        return sameFrame(speed.ask.b);
      }
      if (speed.ask.type === "measure") {
        const { reader } = speed.ask;
        if (reader.type === "distance")
          return (
            DIRECTIONS["velocity.linear"]!.includes(part) &&
            (sameFrame(reader.from) || sameFrame(reader.to))
          );
        if (reader.type === "angle")
          return (
            DIRECTIONS["velocity.angular"]!.includes(part) &&
            (sameFrame(reader.from) || sameFrame(reader.to))
          );
      }
      return false;
    });
  };
  const pressing: ReadonlySet<IPoseRow | null> = new Set(
    held.filter(({ presses }) => presses).map(({ row }) => row),
  );
  const asked: (readonly IRateRow[])[] = [[
    ...freedoms.map((_: IPoseProblem.IFreedom, unknown: number): IRateRow => {
      const side: number = pressed[unknown]!;
      const [below, above] = [box.limits[unknown]!, box.limits[count + unknown]!];
      return {
        change: unit(unknown), weight: 1, sharpness: 0, speed: null, behind: [side > 0 ? above : below, side < 0 ? below : above],
        least: side !== 0 || atLeast[unknown] === 1 ? 0 : -Infinity, most: side !== 0 || atMost[unknown] === 1 ? 0 : Infinity,
      };
    }),
    ...box.lines.filter(({ room }) => room <= REACHED).map((
      { terms, limit },
    ): IRateRow => {
      const passes: boolean = limit?.field !== "speed" && terms.every((
        [unknown],
      ) => props.passing?.includes(bodies[freedoms[unknown]!.body]!.body) === true);
      const change: Float64Array = new Float64Array(count);
      for (const [unknown, share] of terms)
        change[unknown] = change[unknown]! + share;
      return { change, least: passes ? 0 : -Infinity, most: 0, weight: 1, sharpness: 0, speed: null, behind: [null, limit] };
    }),
  ]];
  for (const [index, { phase, rank }] of ranks.entries()) {
    asked.push(
      rows[index]!.flatMap((row: IPoseRow): readonly IRateRow[] => {
        const { change, rate, drift, lower, upper, weight } = row;
        if (drift === null || spoken(row)) return [];
        if (Math.abs(rowError(row)) > 1) {
          const follows: boolean = lower === upper &&
            (row.part === "x" || row.part === "y" || row.part === "z") &&
            props.ways.some(({ statement }) => statement === row.statement);
          if (!follows) return [];
        }
        const wanted: number = rate - drift;
        const name: IAutoMovieStagingOpponent | null = nameOf(row);
        const own: Omit<IRateRow, "least" | "most"> = {
          change,
          weight,
          sharpness: sharpnessOf(bodies, row.unit, row.tolerance),
          speed: null,
          behind: [name, name],
        };
        if (lower === upper || pressing.has(row))
          return [{ ...own, least: wanted, most: wanted }];
        if (upper <= AT_BOUND)
          return [{ ...own, least: -Infinity, most: wanted }];
        return lower >= -AT_BOUND
          ? [{ ...own, least: wanted, most: Infinity }]
          : [];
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
            speed,
            behind: [name, name],
          };
        },
      ),
    );
  }
  if (rates !== null)
    asked.push(freedoms.map(({ scale }, unknown: number): IRateRow => ({
      change: unit(unknown), least: rates.least[unknown]! / scale, most: rates.most[unknown]! / scale, weight: 1, sharpness: 0, speed: null, behind: [null, null],
    })));
  return asked;
}
