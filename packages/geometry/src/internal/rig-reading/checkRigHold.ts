import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { DIRECTION_NAMES } from "./DIRECTION_NAMES";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkRange } from "./checkRange";

/**
 * Test what a rig states between two frames.
 *
 * A rig has no clock, so every value is a plain number.
 *
 * @param rested Whether a direction may rest where the chain of a site rests.
 */
export function checkRigHold(
  report: IReadingReport,
  segments: ReadingPath,
  hold: IAutoMovieDirections,
  rested: boolean,
): void {
  const turns: number[] = [];
  for (const name of DIRECTION_NAMES) {
    const direction: IAutoMovieDirection | undefined = hold[name];
    if (direction === undefined || direction.type === "open") continue;
    if (
      direction.type === "kept" ||
      (direction.type === "rested" &&
      (rested === false ||
      direction.at !== undefined))
    )
      refuseClock([...segments, name], direction.type, "A direction that no moment decides");
    if (direction.type === "held") {
      if (typeof direction.value !== "number")
        refuseClock([...segments, name, "value"], null, "A plain number");
      else if (name.startsWith("turn")) turns.push(direction.value);
    }
    if (direction.type !== "bounded") continue;
    const { least, most } = direction;
    for (const [side, bound] of [["least", least], ["most", most]] as const)
      if (bound !== undefined && typeof bound !== "number")
        refuseClock([...segments, name, side], null, "A plain number");
    if (least === undefined && most === undefined)
      addFinding(report, {
        kind: "missing",
        segments: [...segments, name],
        expected: "A least or a greatest value",
        reason: `${name} is bounded without a bound.`,
        fix: "State a bound, or leave the direction open.",
      });
    if (typeof least === "number" && typeof most === "number")
      checkRange(report, [...segments, name], { least, most });
  }
  const [x = 0, y = 0, z = 0]: readonly number[] = turns;
  const turn: number = AutoMovieGeometryMath.hypot(x, y, z);
  if (turn > HALF_TURN)
    addFinding(report, {
      kind: "range",
      segments,
      value: turn,
      expected: "Held turns of 180 degrees together at most",
      reason: `The held turns make a rotation of ${turn} degrees, which has no single meaning.`,
      fix: "State the same attitude by the shorter turn.",
      feasible: { kind: "range", minimum: 0, maximum: HALF_TURN, unit: "deg" },
    });

  function refuseClock(
    place: ReadingPath,
    value: string | null,
    expected: string,
  ): void {
    addFinding(report, {
      kind: "unsupported",
      segments: place,
      value,
      expected,
      reason: "A rig has no clock, so nothing in it changes or is read at a moment.",
      fix: "State the number here, and what changes in a statement.",
    });
  }
}

/** Half a turn, degrees. */
const HALF_TURN: number = 180;
