import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { weightQuadrupedSwingChord } from "./weightQuadrupedSwingChord";
import { blendQuadrupedSwingChord } from "./blendQuadrupedSwingChord";
import { localQuadrupedSwingChord } from "./localQuadrupedSwingChord";

/**
 * Prepare a world-anchored swing between two fixed footholds.
 * @param lifting The lifting foothold, world.
 * @param released The body's placement at release.
 * @param landing The landing foothold, world.
 * @param touched The body's placement at touchdown.
 * @returns The world point at the current placement and eased swing share.
 */
export function prepareCarriedQuadrupedSwingChord(
  lifting: IAutoMovieVector3,
  released: IAutoMovieTransform,
  landing: IAutoMovieVector3,
  touched: IAutoMovieTransform,
): (current: IAutoMovieTransform, amount: number, share?: number) => IAutoMovieVector3 {
  const localAt: (amount: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      localQuadrupedSwingChord(lifting, released),
      localQuadrupedSwingChord(landing, touched),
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
