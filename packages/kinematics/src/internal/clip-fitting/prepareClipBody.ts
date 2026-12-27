import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipBody } from "./IClipBody";
import { fixRigSite } from "./fixRigSite";

/** Prepare a rig to place its sites on many sweeps, because each is fixed on its link once for all of them. */
export function prepareClipBody(
  rig: IAutoMovieResolvedRig,
): (links: Float64Array) => IClipBody {
  const fixed: readonly IAutoMovieResolvedRig.IFixed[] = rig.sites.flatMap(
    ({ link }, site) => (link >= 0 ? [fixRigSite(rig, site)] : []),
  );
  return (links) => ({
    links,
    sites: Float64Array.from(
      fixed.flatMap(({ link, transform }) => {
        const { x, y, z } = V.add(
          vectorAt(links, 7 * link),
          Q.rotateVector(quaternionAt(links, 7 * link + 3), transform.position),
        );
        return [x, y, z];
      }),
    ),
  });
}
