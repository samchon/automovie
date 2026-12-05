import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { weightQuadrupedSwingChord } from "./weightQuadrupedSwingChord";
import { blendQuadrupedSwingChord } from "./blendQuadrupedSwingChord";

/**
 * Prepare a world-anchored swing between two fixed footholds.
 * Parameter lifting: The lifting foothold, world.
 * Parameter released: The body's placement at release.
 * Parameter landing: The landing foothold, world.
 * Parameter touched: The body's placement at touchdown.
 * Returns: The world point at the current placement and eased swing share.
 */
export function prepareCarriedQuadrupedSwingChord(
  lifting: IAutoMovieVector3,
  released: IAutoMovieTransform,
  landing: IAutoMovieVector3,
  touched: IAutoMovieTransform,
): (current: IAutoMovieTransform, amount: number, share?: number) => IAutoMovieVector3 {
  const localAt: (amount: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      local(lifting, released),
      local(landing, touched),
    );
  const groundAt: (amount: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(lifting, landing);
  return (
    current: IAutoMovieTransform,
    amount: number,
    share: number = weightQuadrupedSwingChord(amount),
  ): IAutoMovieVector3 => {
    const body: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      current.translation,
      AutoMovieEngineQuaternion.rotateVector(
        current.rotation,
        localAt(amount),
      ),
    );
    // The ground chord gives way to the body path away from the footholds.
    const ground: IAutoMovieVector3 = groundAt(amount);
    return {
      x: blendQuadrupedSwingChord(ground.x, body.x, share),
      y: ground.y,
      z: blendQuadrupedSwingChord(ground.z, body.z, share),
    };
  };
}

/**
 * A world point in a body frame.
 */
function local(
  point: IAutoMovieVector3,
  frame: IAutoMovieTransform,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    AutoMovieEngineVector3.subtract(point, frame.translation),
  );
}
