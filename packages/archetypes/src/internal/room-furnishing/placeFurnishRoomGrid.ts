import type { IFurnishRoomGrid } from "./IFurnishRoomGrid";
import type { IFurnishRoomGroupPart } from "./IFurnishRoomGroupPart";
import type { IFurnishingRectPlacement } from "./IFurnishingRectPlacement";
import type { IFurnishingRectRect } from "./IFurnishingRectRect";
import { furnishRoomCapacityError } from "./furnishRoomCapacityError";
import { furnishRoomRole } from "./furnishRoomRole";
import { obstructionFurnishingRect } from "./obstructionFurnishingRect";
import { shiftFurnishingRect } from "./shiftFurnishingRect";
import { withinFurnishingRect } from "./withinFurnishingRect";

/**
 * Fill the grid's missing roles slot by slot: a slot is taken when the whole
 * group box fits the room and every missing member's box enters no blocked
 * rectangle. A group with no slot left refuses the count, giving the groups
 * placed before it as the count that fits.
 *
 * Slots step an aisle in from the room's `-X -Z` corner, a group box and an
 * aisle apart, along `X` first.
 *
 * @param id The occurrence id a refusal names.
 * @param grid The repeated group and its count.
 * @param prototype The group's members at its own origin.
 * @param room The useful room.
 * @param aisle The clear aisle around and between groups, metres.
 * @param blocked The rectangles already blocked.
 * @param placed The placements by role, extended with each missing member.
 * @throws {AutoMovieArchetypeRefusal} When a group finds no slot, giving the
 *   count that fits.
 */
export function placeFurnishRoomGrid(
  id: string,
  grid: IFurnishRoomGrid,
  prototype: readonly IFurnishRoomGroupPart[],
  room: IFurnishingRectRect,
  aisle: number,
  blocked: ReadonlyMap<string, IFurnishingRectRect>,
  placed: Map<string, IFurnishingRectPlacement>,
): void {
  const group: IFurnishingRectRect = {
    minX: Math.min(
      ...prototype.map((p: IFurnishRoomGroupPart): number => p.placement.rect.minX),
    ),
    maxX: Math.max(
      ...prototype.map((p: IFurnishRoomGroupPart): number => p.placement.rect.maxX),
    ),
    minZ: Math.min(
      ...prototype.map((p: IFurnishRoomGroupPart): number => p.placement.rect.minZ),
    ),
    maxZ: Math.max(
      ...prototype.map((p: IFurnishRoomGroupPart): number => p.placement.rect.maxZ),
    ),
  };
  const width: number = room.maxX - room.minX;
  const depth: number = room.maxZ - room.minZ;
  const groupWidth: number = group.maxX - group.minX;
  const groupDepth: number = group.maxZ - group.minZ;
  const pitchX: number = groupWidth + aisle;
  const pitchZ: number = groupDepth + aisle;
  const columns: number = Math.max(
    0,
    1 + Math.floor((width - 2 * aisle - groupWidth) / pitchX),
  );
  const rows: number = Math.max(
    0,
    1 + Math.floor((depth - 2 * aisle - groupDepth) / pitchZ),
  );
  const capacity: number = columns * rows;

  // Groups take slots in order, so the first group no slot is left for bounds
  // the count that fits: every group before it furnishes in the same slots.
  let slot: number = 0;
  for (let index: number = 1; index <= grid.count; ++index) {
    const missing: IFurnishRoomGroupPart[] = prototype.filter(
      (p: IFurnishRoomGroupPart): boolean =>
        !placed.has(furnishRoomRole(grid.prefix, index, p.role)),
    );
    if (missing.length === 0) continue;

    let offset: readonly [number, number] | null = null;
    for (; slot < capacity && offset === null; ++slot) {
      const x: number =
        room.minX + aisle + (slot % columns) * pitchX - group.minX;
      const z: number =
        room.minZ + aisle + Math.floor(slot / columns) * pitchZ - group.minZ;
      const occupied: IFurnishingRectRect = shiftFurnishingRect(group, x, z);
      if (
        withinFurnishingRect(occupied, room) &&
        missing.every(
          (p: IFurnishRoomGroupPart): boolean =>
            obstructionFurnishingRect(
              shiftFurnishingRect(p.placement.rect, x, z),
              blocked,
            ) === undefined,
        )
      )
        offset = [x, z];
    }
    if (offset === null)
      throw furnishRoomCapacityError(id, grid.capacity, grid.count, index - 1);
    const [x, z] = offset;
    for (const part of missing)
      placed.set(furnishRoomRole(grid.prefix, index, part.role), {
        ...part.placement,
        x: part.placement.x + x,
        z: part.placement.z + z,
        rect: shiftFurnishingRect(part.placement.rect, x, z),
      });
  }
}
