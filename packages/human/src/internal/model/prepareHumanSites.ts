import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieCompilerModel as Model,
} from "@automovie/interface";

import { prepareResolveHumanoidSurfacePointNormal } from "../humanoid-surfaces/prepareResolveHumanoidSurfacePointNormal";
import type { IHumanPlacedSite } from "./IHumanPlacedSite";
import type { IHumanSites } from "./IHumanSites";
import { humanFinding } from "./humanFinding";

/** Measure sites of a body once, and read them on its placed bones afterwards. */
export function prepareHumanSites(
  names: readonly Model.ISite["site"][],
  measure: (name: Model.ISite["site"]) =>
    IAutoMovieResult<IAutoMovieModelProducts.ISite, IAutoMovieCompilerFinding, IAutoMovieModelProducts.ISite | null>,
): IAutoMovieResult<IHumanSites, IAutoMovieCompilerFinding, null> {
  const sites: IAutoMovieModelProducts.ISite[] = [];
  const errors: IAutoMovieCompilerFinding[] = [];
  for (const site of names) {
    const result = measure(site);
    if (result.success) sites.push(result.value);
    else errors.push(...result.errors);
  }
  if (errors.length) return { success: false, value: null, errors };
  const frames = sites.map((site) => ({
    bone: site.bone,
    index: Index[site.bone],
    place: prepareResolveHumanoidSurfacePointNormal(site),
    rotation: Rotation.aimPlane(
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      site.normal,
      site.forward,
      0,
    ),
  }));
  return { success: true, value: {
    sites,
    read(bones) {
      const value: IHumanPlacedSite[] = [];
      const missing: IAutoMovieCompilerFinding[] = [];
      for (const { bone, index, place, rotation } of frames) {
        const carrier = bones[index];
        if (carrier?.bone !== bone) {
          missing.push({ ...humanFinding("human.prepareSites", "reference", ["bones", index],
            "the resolved " + bone + " carrier", "The requested site has no carrier.", bone),
            path: "$.bones[" + index + "]" });
          continue;
        }
        value.push({ ...place({ position: carrier.worldPosition, rotation: carrier.worldRotation }), rotation: Q.multiply(carrier.worldRotation, rotation) });
      }
      return missing.length ? { success: false, value: null, errors: missing } : { success: true, value };
    },
  } };
}
