import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieCompilerModel,
} from "@automovie/interface";

import type { IHumanPlacedSite } from "./IHumanPlacedSite";
import type { IHumanSites } from "./IHumanSites";
import { humanFinding } from "./humanFinding";

/** Measure sites of a body once, and read them on its placed links afterwards. */
export function prepareHumanSites(
  names: readonly IAutoMovieCompilerModel.ISite["site"][],
  measure: (name: IAutoMovieCompilerModel.ISite["site"]) =>
    IAutoMovieResult<IAutoMovieModelProducts.ISite, IAutoMovieCompilerFinding, IAutoMovieModelProducts.ISite | null>,
): IAutoMovieResult<IHumanSites, IAutoMovieCompilerFinding, IHumanSites | null> {
  const sites: IHumanSites["sites"][number][] = [];
  const errors: IAutoMovieCompilerFinding[] = [];
  const warnings: IAutoMovieCompilerFinding[] = [];
  for (const [index, site] of names.entries()) {
    const result = measure(site);
    if (result.warnings) warnings.push(...result.warnings);
    if (result.value !== null) sites.push({ ...result.value, index });
    if (!result.success) errors.push(...result.errors);
  }
  const notices = warnings.length ? { warnings } : {};
  if (errors.length && !sites.length) return { success: false, value: null, errors, ...notices };
  const frames = sites.map((site) => ({
    site,
    rotation: AutoMovieGeometryRotationOperations.aimPlane(
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      site.normal,
      site.forward,
      0,
    ),
  }));
  const reader: IHumanSites = {
    sites,
    read(frameOf) {
      const value: IHumanPlacedSite[] = [];
      const missing: IAutoMovieCompilerFinding[] = errors.slice();
      for (const { site: { index, bone, point, normal }, rotation } of frames) {
        const carrier = frameOf(bone);
        if (carrier === undefined) {
          missing.push({ ...humanFinding("human.prepareSites", "reference", [bone],
            "the placed link " + bone, "The requested site has no carrier.", bone),
            path: "$." + bone });
          continue;
        }
        value.push({
          index,
          point: AutoMovieGeometryVector3.add(carrier.position, AutoMovieGeometryQuaternion.rotateVector(carrier.rotation, point)),
          normal: AutoMovieGeometryQuaternion.rotateVector(carrier.rotation, normal),
          rotation: AutoMovieGeometryQuaternion.multiply(carrier.rotation, rotation),
        });
      }
      return missing.length
        ? { success: false, value: value.length ? value : null, errors: missing, ...notices }
        : { success: true, value, ...notices };
    },
  };
  return errors.length
    ? { success: false, value: reader, errors, ...notices }
    : { success: true, value: reader, ...notices };
}
