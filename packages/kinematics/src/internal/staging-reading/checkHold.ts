import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
} from "@automovie/interface";

import { DIRECTION_NAMES } from "./DIRECTION_NAMES";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkRange } from "./checkRange";

/**
 * Test what holds between two frames.
 *
 * @param lasting Whether it holds for a time. Half a turn then has two ways that are equally
 *   long, and the side would be left to chance.
 */
export function checkHold(
  report: IReadingReport,
  segments: ReadingPath,
  hold: AutoMovieResolvedNumbers<IAutoMovieDirections>,
  lasting: boolean,
): void {
  const turns: number[] = [];
  for (const name of DIRECTION_NAMES) {
    const direction = hold[name];
    if (
      direction?.type === "held" &&
      typeof direction.value === "number" &&
      name.startsWith("turn")
    )
      turns.push(direction.value);
    if (direction?.type !== "bounded") continue;
    const { least, most } = direction;
    if (least === undefined && most === undefined)
      addFinding(report, {
        kind: "missing", segments: [...segments, name], expected: "A least or a greatest value",
        reason: `${name} is bounded without a bound.`, fix: "State a bound, or leave the direction open.",
        remedy: { at: [...segments, name], to: { type: "open" } },
      });
    if (typeof least === "number" && typeof most === "number")
      checkRange(report, [...segments, name], { least, most });
  }
  const [x = 0, y = 0, z = 0]: readonly number[] = turns;
  const turn: number = AutoMovieGeometryMath.hypot(x, y, z);
  if (turn > HALF_TURN || (lasting && turn === HALF_TURN))
    addFinding(report, {
      kind: "range", segments, value: turn, expected: `Held turns ${lasting ? "below" : "of at most"} ${HALF_TURN} degrees together`,
      reason: `The held turns make a rotation of ${turn} degrees, which has no single meaning.`,
      fix: lasting ? "Name one of both frames through an offset with this turn." : "State the same attitude by the shorter turn.",
      feasible: { kind: "range", minimum: 0, maximum: HALF_TURN, unit: "deg", ...(lasting ? { open: "maximum" as const } : {}) },
    });
}

/** Half a turn, degrees. */
const HALF_TURN: number = 180;
