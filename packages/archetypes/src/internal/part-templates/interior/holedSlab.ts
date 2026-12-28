import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";

/**
 * A level slab or an upright wall round a rectangular hole that goes down through it, as the four
 * blocks round that hole.
 *
 * @param name The first part of the name of each block.
 * @param low Its corner with the lesser coordinates.
 * @param high Its corner opposite to that one.
 * @param hole The two sides of the hole across and from back to front, metres, the lesser first.
 */
export function holedSlab(
  material: IPartSolid["material"],
  name: string,
  low: PartPoint,
  high: PartPoint,
  hole: Readonly<{
    x: readonly [PartMeasure, PartMeasure];
    z: readonly [PartMeasure, PartMeasure];
  }>,
  weight: Readonly<Pick<IPartSolid, "weight">> = {},
): Readonly<Record<string, IPartSolid>> {
  const [, bottom, rear] = low;
  const [, top, fore] = high;
  const block = (from: PartPoint, to: PartPoint): IPartSolid =>
    blockSolid(material, from, to, weight);
  return {
    [`${name}Right`]: block(low, [hole.x[0], top, fore]),
    [`${name}Left`]: block([hole.x[1], bottom, rear], high),
    [`${name}Back`]: block([hole.x[0], bottom, rear], [hole.x[1], top, hole.z[0]]),
    [`${name}Front`]: block([hole.x[0], bottom, hole.z[1]], [hole.x[1], top, fore]),
  };
}
