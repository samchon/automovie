import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieModel,
  IAutoMoviePropBox,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/*
 * Plan rectangles and placed rest boxes in a furnished room's frame.
 *
 * The room planner and its relation resolver share these: a placement turns a
 * model's measured rest box about +Y, projects it onto XZ and translates it,
 * and every fit test compares those plan rectangles. Rectangles are full
 * height, so two pieces whose plans overlap conflict at any elevation.
 */
export namespace FurnishingRect {
  /*
   * XZ occupancy in the room frame, in metres.
   */
  export interface IRect {
    /*
     * Lower X edge.
     */
    minX: number;

    /*
     * Upper X edge.
     */
    maxX: number;

    /*
     * Lower Z edge.
     */
    minZ: number;

    /*
     * Upper Z edge.
     */
    maxZ: number;
  }

  /*
   * A model placed in the room frame with its turned plan box.
   */
  export interface IPlacement {
    /*
     * The placed model.
     */
    model: IAutoMovieModel;

    /*
     * The model's measured rest box in its own frame, in metres.
     */
    bounds: IAutoMoviePropBox;

    /*
     * Model origin on X, in metres.
     */
    x: number;

    /*
     * Model origin on Y above the floor, in metres.
     */
    y: number;

    /*
     * Model origin on Z, in metres.
     */
    z: number;

    /*
     * Unit yaw used for both the box and the staged transform.
     */
    rotation: IAutoMovieQuaternion;

    /*
     * Box of the turned model, translated into the room frame.
     */
    rect: IRect;
  }

  /*
   * Box-coordinate tolerance in metres, as in prop placement.
   */
  export const EPSILON: number = 1e-9;

  /*
   * Place a model at a room position and heading with its underside on the
   * floor, and project its turned rest box onto XZ.
   * Parameter model: The placed model.
   * Parameter bounds: Its measured rest box.
   * Parameter x: Origin X in metres.
   * Parameter z: Origin Z in metres.
   * Parameter heading: Turn about +Y in degrees.
   * Returns: The placement, its origin lifted by the box's underside depth.
   */
  export function locate(
    model: IAutoMovieModel,
    bounds: IAutoMoviePropBox,
    x: number,
    z: number,
    heading: number,
  ): IPlacement {
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle(
        { x: 0, y: 1, z: 0 },
        heading % 360,
      );
    return {
      model,
      bounds,
      x,
      y: -bounds.min.y,
      z,
      rotation,
      rect: shift(project(plan(bounds), rotation), x, z),
    };
  }

  /*
   * The XZ rectangle of a model-local box.
   */
  export function plan(bounds: IAutoMoviePropBox): IRect {
    return {
      minX: bounds.min.x,
      maxX: bounds.max.x,
      minZ: bounds.min.z,
      maxZ: bounds.max.z,
    };
  }

  /*
   * Enclose the four corners of a yawed rectangle in the room frame.
   */
  export function project(box: IRect, rotation: IAutoMovieQuaternion): IRect {
    const corners: IAutoMovieVector3[] = [];
    for (const x of [box.minX, box.maxX])
      for (const z of [box.minZ, box.maxZ])
        corners.push(
          AutoMovieEngineQuaternion.rotateVector(rotation, { x, y: 0, z }),
        );
    return {
      minX: Math.min(...corners.map((p: IAutoMovieVector3): number => p.x)),
      maxX: Math.max(...corners.map((p: IAutoMovieVector3): number => p.x)),
      minZ: Math.min(...corners.map((p: IAutoMovieVector3): number => p.z)),
      maxZ: Math.max(...corners.map((p: IAutoMovieVector3): number => p.z)),
    };
  }

  /*
   * Translate an occupied XZ rectangle.
   */
  export function shift(box: IRect, x: number, z: number): IRect {
    return {
      minX: box.minX + x,
      maxX: box.maxX + x,
      minZ: box.minZ + z,
      maxZ: box.maxZ + z,
    };
  }

  /*
   * Whether two rectangles share area; touching within the tolerance is
   * allowed.
   */
  export function overlaps(a: IRect, b: IRect): boolean {
    return (
      Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > EPSILON &&
      Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > EPSILON
    );
  }

  /*
   * Whether the whole box lies inside the recipient bounds.
   */
  export function within(box: IRect, room: IRect): boolean {
    return (
      box.minX >= room.minX - EPSILON &&
      box.maxX <= room.maxX + EPSILON &&
      box.minZ >= room.minZ - EPSILON &&
      box.maxZ <= room.maxZ + EPSILON
    );
  }

  /*
   * Name the first occupied or reserved rectangle this box enters.
   */
  export function obstruction(
    box: IRect,
    blocked: ReadonlyMap<string, IRect>,
  ): string | undefined {
    for (const [id, other] of blocked) if (overlaps(box, other)) return id;
    return undefined;
  }

  /*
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
  export function nearestClear(
    local: IRect,
    room: IRect,
    blocked: ReadonlyMap<string, IRect>,
    request: IOrigin,
  ): IOrigin | null {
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
    let best: IOrigin | null = null;
    let distance: number = Infinity;
    for (const x of xs)
      for (const z of zs) {
        const box: IRect = shift(local, x, z);
        if (!within(box, room) || obstruction(box, blocked) !== undefined)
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

  /*
   * A room-frame model origin on the floor plan, in metres.
   */
  export interface IOrigin {
    /*
     * Origin X.
     */
    x: number;

    /*
     * Origin Z.
     */
    z: number;
  }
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
