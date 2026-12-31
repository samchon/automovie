import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { readNumber } from "./readNumber";
import { windingOf } from "./windingOf";

/**
 * Count the whole turns of a supplemental goal from its two headings, and write them into its
 * occurrence. A half turn belongs to the short arc. A short arc alone has no supplemental goal.
 * An authored count of zero, in contrast, tells the solver to keep that arc.
 *
 * The headings are numbers of the goal like any other, so a draw, a table or a shared name gives
 * what it gives everywhere in its scope. A heading that has no number leaves its finding and a
 * count of 0, so that the other faults of the goal are told as well.
 *
 * @returns `false` when the short arc alone reaches the heading, so that there is no such goal.
 */
export function readWinding(reading: IReading, entry: IReadingEntry): boolean {
  const { node, segments } = entry;
  const winding = windingOf(node);
  if (winding === null || node.type !== "goal" || node.aim.type !== "frame")
    return true;
  const { errors } = reading.report;
  const before: number = errors.length;
  const [from, to] = (["from", "to"] as const).map((side): number =>
    readNumber(reading, entry, [...segments, "aim", "turns", "count", side], winding[side], {}),
  ) as [number, number];
  const degrees: number = errors.length > before ? 0 : to - from;
  if (errors.length === before && Math.abs(degrees) <= 180) return false;
  const count: number = degrees === 0
    ? 0
    : Math.sign(degrees) * Math.ceil((Math.abs(degrees) - 180) / 360);
  entry.node = {
    ...node,
    aim: { ...node.aim, turns: { ...node.aim.turns!, count } },
  };
  return true;
}
