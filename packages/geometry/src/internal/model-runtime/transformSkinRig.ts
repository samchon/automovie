import type {
  IAutoMovieSkinRig,
  IAutoMovieTransform,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";

/**
 * Move a drawing rig's rest root by one rigid model transform.
 *
 * Joint frames, floors, twists, readings, sites and loose coordinates are link-local
 * or root-link-local, so composing the transform onto `root` moves the whole rig once.
 */
export function transformSkinRig(
  skinRig: IAutoMovieSkinRig,
  transform: IAutoMovieTransform,
): IAutoMovieSkinRig {
  const moved: IAutoMovieTransform = compose(
    transform,
    of(skinRig.root.position, skinRig.root.rotation),
  );
  return {
    ...skinRig,
    root: {
      position: moved.translation,
      rotation: moved.rotation,
    },
  };
}
