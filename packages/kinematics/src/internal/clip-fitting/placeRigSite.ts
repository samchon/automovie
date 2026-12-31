import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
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
  return AutoMovieGeometryRigidTransform.prepareCompose({ position: vectorAt(frames, offset), rotation: quaternionAt(frames, offset + 3) })(
    transform,
  );
}
