import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieQuaternion, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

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
  rotation?: IAutoMovieQuaternion,
): IAutoMovieStagingBody {
  return testInputs.placeStand(id, top, half, rotation);
}
