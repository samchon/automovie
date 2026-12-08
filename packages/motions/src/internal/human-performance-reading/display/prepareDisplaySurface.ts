import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { unavailable } from "../unavailable";
import type { ContactPoint } from "./ContactPoint";
import type { IPersonDemand } from "./IPersonDemand";

/** Read a material surface from its demanded bone, or report unsupported geometry. */
export function prepareDisplaySurface(
  owner: IPersonDemand,
  surface: IAutoMovieHumanoidSurfaces.IFrame | undefined,
): (bones: IAutoMovieResolvedBones) => ContactPoint {
  if (surface === undefined)
    return (): ContactPoint => unavailable("unsupportedGeometry");
  const slot: number = AutoMovieEngineBoneIndex[surface.bone];
  if (owner.person.performer.body.rest[slot] === undefined)
    return (): ContactPoint => unavailable("unsupportedGeometry");
  owner.world.push(surface.bone);
  const project =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
      surface,
    );
  return (bones): ContactPoint => {
    const bone: IAutoMovieResolvedBone | undefined = bones[slot];
    return bone === undefined
      ? unavailable("unsupportedGeometry")
      : { geometry: { type: "normal", ...project(bone) } };
  };
}
