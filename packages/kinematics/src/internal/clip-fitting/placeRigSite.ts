import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { clipPlaceAt } from "./clipPlaceAt";
import { clipTurnAt } from "./clipTurnAt";
import { fixRigSite } from "./fixRigSite";

/** Where a site stands, from the links as a sweep returns them. One on loose matter stands where the matter rests. */
export function placeRigSite(
  rig: IAutoMovieResolvedRig,
  frames: Float64Array,
  site: number,
): IAutoMovieRigidTransform {
  const { link, transform }: IAutoMovieResolvedRig.IFixed = fixRigSite(
    rig,
    site,
  );
  const offset: number = 7 * link;
  return Rigid.prepareCompose({ position: clipPlaceAt(frames, offset), rotation: clipTurnAt(frames, offset + 3) })(
    transform,
  );
}
