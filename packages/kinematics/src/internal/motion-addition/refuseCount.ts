import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import { refuseAddition } from "./refuseAddition";

/** Refuse an addition that would take more pieces than a curve may have. */
export function refuseCount(statement: number, count: number): ReturnType<typeof refuseAddition> {
  return refuseAddition(statement, {
    kind: "range",
    value: count,
    expected: `At most ${MOST_PIECES} pieces in one curve`,
    reason: `Within the tolerance the addition takes ${count} pieces.`,
    fix: "State a lower frequency, a longer period, a shorter interval or a greater tolerance.",
  });
}
