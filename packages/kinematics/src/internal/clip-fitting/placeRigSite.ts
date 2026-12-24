import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigidTransform, IAutoMovieRigSite } from "@automovie/interface";

import { clipPlaceAt } from "./clipPlaceAt";
import { clipTurnAt } from "./clipTurnAt";

/** Where a site on a link stands, from the links as a sweep returns them. */
export function placeRigSite(rig: IAutoMovieResolvedRig, frames: Float64Array, site: number): IAutoMovieRigidTransform {
  const { on }: IAutoMovieRigSite = rig.rig.sites![site]!;
  if (on.type !== "link") throw new Error(`Site ${rig.sites[site]!.id} was admitted although it follows loose matter.`);
  const offset: number = 7 * rig.sites[site]!.link;
  return Rigid.prepareCompose({ position: clipPlaceAt(frames, offset), rotation: clipTurnAt(frames, offset + 3) })(on.frame);
}
