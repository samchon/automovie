import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { physicalPrincipalAxes } from "../physical-mass-properties/physicalPrincipalAxes";
import { addScaled, scale } from "../vectors/vector3";

type Matter = Pick<IModelForm, "volume" | "centroid" | "unit" | "inertiaRotation">;

/**
 * What is left of some solids where others that lie within them are taken out, all in one
 * frame.
 *
 * Volumes, first moments and inertia add up, so what is taken out counts as negative matter.
 *
 * @throws RangeError when nothing is left.
 */
export function remainingMatter(
  whole: readonly Matter[],
  removed: readonly Matter[],
): Matter {
  const rows: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
  let volume: number = 0;
  let first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [solids, sign] of [[whole, 1], [removed, -1]] as const)
    for (const solid of solids) {
      const signed: number = sign * solid.volume;
      volume += signed;
      first = addScaled(first, solid.centroid, signed);
      rows.push({
        mass: signed,
        centerOfMass: solid.centroid,
        inertia: scale(solid.unit, signed),
        inertiaRotation: solid.inertiaRotation,
      });
    }
  if (volume <= 0)
    throw new RangeError("Nothing is left of a solid where another is taken out");
  const centroid: IAutoMovieVector3 = scale(first, 1 / volume);
  const { moments, rotation }: IAutoMoviePrincipalTensorFrame = physicalPrincipalAxes(
    preparePhysicalInertiaTensor(rows)(rows, centroid),
  );
  return {
    volume,
    centroid,
    unit: scale(moments, 1 / volume),
    inertiaRotation: rotation,
  };
}
