import type { IAutoMovieQuaternion, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { createBlockRig } from "./createBlockRig";
import { placeBody } from "./placeBody";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/**
 * A block that never moves, with its site `top` in the middle of its upper face.
 *
 * @param top The middle of the upper face in the world. Its height is that of the
 *   block.
 * @param half Half the sides of that face.
 */
export function placeStand(
  id: string,
  top: IAutoMovieVector3,
  half: { readonly x: number; readonly z: number },
  rotation: IAutoMovieQuaternion = TRIAL_ORIGIN.rotation,
): IAutoMovieStagingBody {
  const height: number = top.y / 2;
  return placeBody(id, createBlockRig({
    id, half: { x: half.x, y: height, z: half.z }, mass: null,
    sites: [{ id: "top", frame: { position: { x: 0, y: height, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, patch: half }],
  }), { place: { position: { x: top.x, y: height, z: top.z }, rotation } }, true);
}
