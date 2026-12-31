import type { IVector } from "./IVector.ts";
import { createBlockRig } from "./createBlockRig.ts";
import { identityRotation } from "./identityRotation.ts";
import { placeBody } from "./placeBody.ts";

/**
 * A block that never moves, with its site `top` in the middle of its upper face.
 *
 * @param top The middle of the upper face in the world. Its height is that of the
 *   block.
 * @param half Half the sides of that face.
 */
export function placeStand(
  id: string,
  top: IVector,
  half: { readonly x: number; readonly z: number },
  rotation: IVector & { readonly w: number } = identityRotation(),
) {
  const height: number = top.y / 2;
  return placeBody(id, createBlockRig({
    id, half: { x: half.x, y: height, z: half.z }, mass: null,
    sites: [{ id: "top", frame: { position: { x: 0, y: height, z: 0 }, rotation: identityRotation() }, patch: half }],
  }), { place: { position: { x: top.x, y: height, z: top.z }, rotation } }, true);
}
