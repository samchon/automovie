import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { wardrobeAffordanceFrame } from "./wardrobeAffordanceFrame";
import { createWardrobeRefusal } from "./createWardrobeRefusal";

/**
 * A true aperture's middle rather than its lower-edge origin.
 */
export function wardrobeOpeningMidpoint(
  aperture: IAutoMovieAffordance,
): IAutoMovieRigidTransform {
  const f: IAutoMovieRigidTransform = wardrobeAffordanceFrame(aperture);
  if (
    aperture.height === undefined ||
    aperture.width === undefined ||
    aperture.height <= 0 ||
    aperture.width <= 0
  )
    throw createWardrobeRefusal(
      "opening",
      aperture.id,
      "the slot supplies no positive opening dimensions",
    );
  return AutoMovieEngineRigidTransform.prepareCompose(f)({
    position: { x: 0, y: aperture.height / 2, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
}
