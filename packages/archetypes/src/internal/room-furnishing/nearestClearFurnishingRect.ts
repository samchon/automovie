import type { IFurnishingRectOrigin } from "./IFurnishingRectOrigin";
import type { IFurnishingRectRect } from "./IFurnishingRectRect";
import { obstructionFurnishingRect } from "./obstructionFurnishingRect";
import { shiftFurnishingRect } from "./shiftFurnishingRect";
import { withinFurnishingRect } from "./withinFurnishingRect";

/**
 * The clear origin nearest a requested one for a box at a fixed heading, or
 * null when the room has none.
 *
 * With `local` the box about its origin, the origins that keep it inside the
 * room form the room shrunk by the box, and each blocked rectangle grown by
 * the box forbids the open rectangle of origins that would share area with
 * it; touching stays clear, as `overlaps` decides. The free origins are that
 * shrunk room minus the grown rectangles, a closed region bounded by
 * axis-aligned lines. The nearest free origin is the request itself or a
 * point on that boundary, which is the request's projection onto one
 * boundary line or a corner where two boundary lines cross, so every
 * candidate pairs an x from the request and the vertical lines with a z from
 * the request and the horizontal lines. The clear candidate nearest the
 * request wins, ties broken by the lesser x and then the lesser z; no lattice
 * search or randomness is involved.
 *
 * Pascal Editor (`pascalorg/editor` at `d1a23f1`, MIT License, Copyright (c)
 * 2026 Pascal Group Inc.) answers a refused placement with a spot that fits
 * (`packages/core/src/building/floor-item-fit.ts`,
 * `packages/core/src/agent-operations/place-items.ts`) and searches for it;
 * furnishing boxes are axis-aligned, so this spot has a closed form.
 */
export function nearestClearFurnishingRect(
  local: IFurnishingRectRect,
  room: IFurnishingRectRect,
  blocked: ReadonlyMap<string, IFurnishingRectRect>,
  request: IFurnishingRectOrigin,
): IFurnishingRectOrigin | null {
  const xs: number[] = [
    request.x,
    room.minX - local.minX,
    room.maxX - local.maxX,
  ];
  const zs: number[] = [
    request.z,
    room.minZ - local.minZ,
    room.maxZ - local.maxZ,
  ];
  for (const other of blocked.values()) {
    xs.push(other.minX - local.maxX, other.maxX - local.minX);
    zs.push(other.minZ - local.maxZ, other.maxZ - local.minZ);
  }
  let best: IFurnishingRectOrigin | null = null;
  let distance: number = Infinity;
  for (const x of xs)
    for (const z of zs) {
      const box: IFurnishingRectRect = shiftFurnishingRect(local, x, z);
      if (
        !withinFurnishingRect(box, room) ||
        obstructionFurnishingRect(box, blocked) !== undefined
      )
        continue;
      const squared: number = (x - request.x) ** 2 + (z - request.z) ** 2;
      if (
        best === null ||
        squared < distance ||
        (squared === distance && (x < best.x || (x === best.x && z < best.z)))
      ) {
        best = { x, z };
        distance = squared;
      }
    }
  return best;
}
