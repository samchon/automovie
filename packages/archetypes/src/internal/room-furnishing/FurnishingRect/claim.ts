import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";

import type { IPlacement } from "./IPlacement";
import type { IRect } from "./IRect";
import { project } from "./project";
import { plan } from "./plan";
import type { IOrigin } from "./IOrigin";
import { within } from "./within";
import { EPSILON } from "./EPSILON";
import { obstruction } from "./obstruction";
import { nearestClear } from "./nearestClear";

/**
 * Accept a placement only when its box fits the room and enters no blocked
 * rectangle, then block its box under its label.
 *
 * Both refusals are `site` refusals of the occurrence at `axis`, the override
 * or generated role, valued at the requested origin `{ x, z }`. A box leaving
 * the room gives, at `<axis>.x` or `<axis>.z` for the first coordinate out of
 * range, that coordinate's range keeping the box inside the room, and its fix
 * gives both ranges. A box entering a blocked rectangle names that rectangle,
 * and its fix gives the nearest clear origin at the same heading, or says
 * that the room has none.
 * Parameter id: Occurrence id the refusal names as its archetype.
 * Parameter label: The blocked-rectangle label the accepted box takes.
 * Parameter axis: The override or generated role the refusal names.
 * Parameter placed: The placement to accept.
 * Parameter room: The useful room.
 * Parameter blocked: Rectangles already blocked, extended on acceptance.
 */
export function claim(
  id: string,
  label: string,
  axis: string,
  placed: IPlacement,
  room: IRect,
  blocked: Map<string, IRect>,
): void {
  const local: IRect = project(plan(placed.bounds), placed.rotation);
  const value: IOrigin = { x: placed.x, z: placed.z };
  if (!within(placed.rect, room)) {
    const xs: IRange = range(room.minX - local.minX, room.maxX - local.maxX);
    const zs: IRange = range(room.minZ - local.minZ, room.maxZ - local.maxZ);
    const offX: boolean =
      placed.rect.minX < room.minX - EPSILON ||
      placed.rect.maxX > room.maxX + EPSILON;
    const fits: boolean =
      xs.maximum! >= xs.minimum! && zs.maximum! >= zs.minimum!;
    throw new AutoMovieArchetypeRefusal({
      kind: "site",
      archetype: id,
      axis: `${axis}.${offX ? "x" : "z"}`,
      value,
      feasible: fits ? (offX ? xs : zs) : null,
      reason: "the box is outside the usable room",
      fix: fits
        ? `place its origin with x from ${xs.minimum} to ${xs.maximum} and z from ${zs.minimum} to ${zs.maximum} at this heading`
        : "turn it or enlarge the room, because its box is wider than the room at this heading",
    });
  }
  const conflict: string | undefined = obstruction(placed.rect, blocked);
  if (conflict !== undefined) {
    const nearest: IOrigin | null = nearestClear(local, room, blocked, value);
    throw new AutoMovieArchetypeRefusal({
      kind: "site",
      archetype: id,
      axis,
      value,
      reason: `the box overlaps ${conflict}`,
      fix:
        nearest === null
          ? "turn it, free a blocked area or enlarge the room, because no clear origin exists in the room at this heading"
          : `move its origin to x ${nearest.x}, z ${nearest.z}, the nearest clear origin at this heading`,
    });
  }
  blocked.set(label, placed.rect);
}

/*
 * A metre range for a refusal's `feasible` field.
 */
type IRange = AutoMovieArchetypeRefusal.IRange;

/*
 * The inclusive metre range from `minimum` to `maximum`.
 */
function range(minimum: number, maximum: number): IRange {
  return { kind: "range", minimum, maximum, unit: "m" };
}
