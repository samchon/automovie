import type { IEnclosed } from "./IEnclosed";
import type { IMeasureQuestion } from "./IMeasureQuestion";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMeasureSpan } from "./IMeasureSpan";
import { compareSpan } from "./compareSpan";

/**
 * Cut a span of a cubic where it passes the bounds of a question.
 *
 * A part between two passages keeps the bounds as a whole or misses them as a whole, so its middle
 * decides, and no part is too short to be answered.
 *
 * @returns `null` for a measure that cannot tell its passages.
 */
export function cutAtBounds(
  source: IMeasureSource,
  start: number,
  end: number,
  question: IMeasureQuestion,
): readonly IMeasureSpan[] | null {
  const { passes } = source;
  if (passes === undefined) return null;
  const { least, most, tolerance } = question;
  const borders: readonly number[] = [
    start,
    ...[
      ...(least === null ? [] : passes(start, end, least.from(start), -tolerance)),
      ...(most === null ? [] : passes(start, end, most.from(start), tolerance)),
    ].sort((a, b) => a - b),
    end,
  ];
  return borders.slice(1).flatMap((to, index): readonly IMeasureSpan[] => {
    const from: number = borders[index]!;
    if (!(to > from)) return [];
    const span: IMeasureSpan = compareSpan(source, from, to, source.enclose(from, to, null), question);
    const middle: number = from + (to - from) / 2;
    const { keeps } = compareSpan(source, middle, middle, source.read(middle, "right"), question);
    // What rounding leaves beyond a bound at a passage itself is none of a part that keeps it.
    return [keeps === true
      ? { ...span, keeps, above: liftTo(span.above, -tolerance), below: liftTo(span.below, -tolerance) }
      : { ...span, keeps }];
  });
}

function liftTo(room: IEnclosed | null, floor: number): IEnclosed | null {
  return room && {
    least: Math.max(room.least, floor),
    most: Math.max(room.most, floor),
    first: Math.max(room.first, floor),
    last: Math.max(room.last, floor),
  };
}
