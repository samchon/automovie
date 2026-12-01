import type { IHumanClearance } from "./IHumanClearance";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { travelHumanPart } from "./travelHumanPart";

/*
 * Whether every pair's room at a span's first second outlasts what the two
 * parts can travel over it, so none is read before its end (Mirtich 1996).
 */
export function clearsHumanSpan(
  span: IHumanTravelSpan,
  rooms: readonly IHumanClearance[],
): boolean {
  const travels: readonly number[] = span.body.tangle.parts.map(
    (_part: object, i: number): number =>
      rooms.some(
        (pair: IHumanClearance): boolean => pair.part === i || pair.other === i,
      )
        ? travelHumanPart(span, i)
        : 0,
  );
  return rooms.every(
    (pair: IHumanClearance): boolean =>
      travels[pair.part]! + travels[pair.other]! < pair.room,
  );
}
