import type { IReadingPart } from "./IReadingPart";
import type { PlainStatement } from "./PlainStatement";

/**
 * Write one part of a relation as a relation of its own, with the edges that its exclusions state.
 *
 * @param part The part. Absent where no exclusion takes anything away.
 */
export function cutRelation(
  whole: Extract<PlainStatement, { readonly type: "relation" }>,
  part: IReadingPart | undefined,
): Extract<PlainStatement, { readonly type: "relation" }> {
  const { except = [], ...plain } = whole;
  if (part === undefined) return plain;
  const { begin: _begin, end: _end, closes, ...rest } = plain;
  const isFirst: boolean = part.whole.entries[0]!.part === part;
  const seconds = closes !== undefined && isFirst ? { closes } : {};
  if (part.empty) return { ...rest, ...seconds };
  const { from, to } = part;
  const begin = from === null ? whole.begin : except[from]!.begin;
  const end = to === null ? whole.end : except[to]!.end;
  return {
    ...rest,
    during: {
      type: "interval",
      from: from === null ? whole.during.from : except[from]!.to!,
      to: to === null ? whole.during.to : except[to]!.from,
    },
    ...(begin === undefined ? {} : { begin }),
    ...(end === undefined ? {} : { end }),
    ...seconds,
  };
}
