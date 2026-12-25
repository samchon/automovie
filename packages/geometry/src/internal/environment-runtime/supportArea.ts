import type {
  IAutoMovieModelPlace,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISiteSurface } from "../affordance-admission/ISiteSurface";
import { siteSurface } from "../affordance-admission/siteSurface";
import { prepareCompose } from "../rigid-transforms/rigidTransform";

/**
 * The outline of a site on which a thing may stand, in the plane of the surface, and the
 * frame of that surface in the model with `+Y` outward. A site without an area has none.
 */
export function supportArea(site: IAutoMovieModelPlace): {
  readonly frame: IAutoMovieRigidTransform;
  readonly outline: readonly IAutoMovieVector3[];
} | null {
  const { surface, frame }: ISiteSurface = siteSurface(site);
  if (surface.type !== "patch") return null;
  return {
    frame: prepareCompose({
      position: site.frame.translation,
      rotation: site.frame.rotation,
    })(frame),
    outline: surface.outline.map(({ x, z }) => ({ x, y: 0, z })),
  };
}
