import type {
  IAutoMovieCompiledModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { betweenForm } from "../model-form/betweenForm";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { physicalPrincipalAxes } from "../physical-mass-properties/physicalPrincipalAxes";
import { identity } from "../rigid-transforms/transform/identity";
import { multiply } from "../rotation/quaternion";
import { add, scale } from "../vectors/vector3";
import type { IResolvedLine } from "./IResolvedLine";
import { lineMesh } from "./lineMesh";
import { lineSection } from "./lineSection";

/** The form of a line at rest. A bent one weighs what its straight pieces weigh together. */
export function lineForm(
  line: IAutoMovieCompiledModel.ILine,
  { points, bars: path = points, across }: IResolvedLine,
  moments: boolean = true,
): IModelForm {
  const { section, radius } = line;
  if (!moments) {
    if (path.length === 2 && points.length === 2) {
      const [from, to] = [path[0]!, path[1]!];
      return section
        ? betweenForm(
            from,
            to,
            { width: section.width, depth: section.thickness },
            false,
            across!,
            false,
          )
        : betweenForm(from, to, radius!, undefined, undefined, false);
    }
    const frame = identity();
    return {
      geometry: {
        type: "mesh",
        mesh: lineMesh(points, lineSection(line, across)),
      },
      frame,
      volume: 0,
      centroid: frame.translation,
      unit: frame.translation,
      inertiaRotation: frame.rotation,
    };
  }
  const bars: IModelForm[] = [];
  for (let i: number = 1; i < path.length; ++i) {
    const [from, to] = [path[i - 1]!, path[i]!];
    bars.push(
      section
        ? betweenForm(
            from,
            to,
            { width: section.width, depth: section.thickness },
            false,
            across!,
          )
        : betweenForm(from, to, radius!),
    );
  }
  if (bars.length === 1 && points.length === 2) return bars[0]!;
  const volume: number = bars.reduce((sum, bar) => sum + bar.volume, 0);
  const centroid: IAutoMovieVector3 = scale(
    bars.reduce(
      (sum, bar) => add(sum, scale(bar.frame.translation, bar.volume)),
      { x: 0, y: 0, z: 0 },
    ),
    1 / volume,
  );
  const weighed = bars.map((bar) => ({
    mass: bar.volume,
    inertia: scale(bar.unit, bar.volume),
    centerOfMass: bar.frame.translation,
    inertiaRotation: multiply(bar.frame.rotation, bar.inertiaRotation),
  }));
  const { moments: principalMoments, rotation } = physicalPrincipalAxes(
    preparePhysicalInertiaTensor(weighed)(weighed, centroid),
  );
  return {
    geometry: {
      type: "mesh",
      mesh: lineMesh(points, lineSection(line, across)),
    },
    frame: identity(),
    volume,
    centroid,
    unit: scale(principalMoments, 1 / volume),
    inertiaRotation: rotation,
  };
}
