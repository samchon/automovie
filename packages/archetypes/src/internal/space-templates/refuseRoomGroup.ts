import type { IAutoMovieArchetypeError } from "@automovie/interface";

/**
 * Say why a keyed room group cannot be laid, or null where its count can stand.
 *
 * A group has one copy per entry of a nonempty JavaScript array.
 *
 * @param room The space that the author composes.
 * @param axis The field of the count, named as the author states it.
 * @param count The count as stated.
 */
export function refuseRoomGroup(
  room: { readonly archetype: string; readonly id: string },
  axis: "stations" | "tables" | "desks",
  count: number,
): IAutoMovieArchetypeError | null {
  if (Number.isInteger(count) && count >= 1 && count <= LONGEST) return null;
  return {
    domain: "archetype",
    kind: "parameter",
    severity: "error",
    archetype: room.archetype,
    axis,
    path: axis,
    value: count,
    expected: `a whole number from 1 to ${LONGEST}`,
    reason: `${axis} is ${count}, so the space stands without the pieces that it counts`,
    fix: `State how many ${axis} the room has.`,
    feasible: { kind: "range", minimum: 1, maximum: LONGEST, unit: "", whole: true },
    location: { subject: room.id },
  };
}

/** The most entries that a JavaScript array has. */
const LONGEST: number = 0xffffffff;
