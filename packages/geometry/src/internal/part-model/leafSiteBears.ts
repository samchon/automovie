import type {
  IAutoMovieModelElement,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { circularSectionLoad } from "../model-runtime/circularSectionLoad";
import { rotateVector } from "../rotation/quaternion";

/**
 * Evaluate the transverse breaking load in newtons at a leaf site carried by a solid
 * circular section fixed at `bears.root`.
 *
 * Uses `M = F * arm = rupture * I / r` with `I = pi * r^4 / 4`, yielding
 * `F = rupture * pi * r^3 / (4 * arm)` for a solid cylinder, strut, or uniform full-circle
 * solid tube without `hollow`.
 */
export function leafSiteBears(
  bears: IAutoMoviePartLeaf.IBears,
  siteOrigin: IAutoMovieVector3,
  shape: IAutoMoviePartLeaf.Shape,
  forms: readonly IModelForm[],
  drawnOnly: boolean,
  hollow?: IAutoMovieModelElement["hollow"],
): number {
  if (drawnOnly || hollow !== undefined || forms.length === 0)
    throw new RangeError("Bearing strength requires a single solid round bar.");
  const section = solidCircularSection(shape, forms);
  if (!section)
    throw new RangeError("Bearing strength requires a single solid round bar.");
  const [x, y, z] = bears.root;
  return circularSectionLoad(bears.rupture, section.radius, section.axis, { x, y, z }, siteOrigin);
}

function solidCircularSection(
  shape: IAutoMoviePartLeaf.Shape,
  forms: readonly IModelForm[],
): { readonly axis: IAutoMovieVector3; readonly radius: number } | null {
  const first: IModelForm | undefined = forms[0];
  if (
    shape.type !== "tube" &&
    forms.length === 1 &&
    first?.geometry.type === "primitive" &&
    first.geometry.shape.type === "cylinder"
  ) {
    return {
      axis: rotateVector(first.frame.rotation, { x: 0, y: 1, z: 0 }),
      radius: first.geometry.shape.radius,
    };
  }
  if (shape.type === "tube" && (!shape.arc || shape.arc.to - shape.arc.from === 360) &&
      shape.stations.length >= 2) {
    const firstStation = shape.stations[0]!;
    const radius: number = firstStation.outer;
    if (radius <= 0) return null;
    let minY: number = Infinity;
    let maxY: number = -Infinity;
    for (const station of shape.stations) {
      if ((station.inner ?? 0) !== 0) return null;
      if (station.outer !== radius) return null;
      if (station.y < minY) minY = station.y;
      if (station.y > maxY) maxY = station.y;
    }
    if (!(maxY > minY)) return null;
    return {
      axis: { x: 0, y: 1, z: 0 },
      radius,
    };
  }
  return null;
}
