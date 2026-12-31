import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { ITouchPair } from "./ITouchPair";

/** The axes of the lower frame, where nothing else is said. */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Place both surfaces of a pair in the axes of the lower frame.
 *
 * @param at The frame of the upper one seen from the frame of the lower one.
 */
export function placeTouchPair(
  { under, over }: ITouchPair,
  at: IAutoMovieRigidTransform,
): readonly [under: IAutoMovieRigidTransform, over: IAutoMovieRigidTransform] {
  return [
    under.at ?? STILL,
    over.at === null
      ? at
      : AutoMovieGeometryRigidTransform.prepareCompose(at)(over.at),
  ];
}
