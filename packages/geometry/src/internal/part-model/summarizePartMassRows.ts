import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompiledModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { add, scale } from "../vectors/vector3";

/** Summarize part mass rows into total mass, center of mass, and principal inertia tensor. */
export function summarizePartMassRows(
  rows: readonly IAutoMovieCombinePhysicalMassProperties.IPart[],
  path: readonly (string | number)[],
  issues: ModelIssues,
): IAutoMovieCompiledModel.IMassProperties | null {
  if (rows.length === 0) return null;
  let mass: number = 0;
  let first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const row of rows) {
    mass += row.mass;
    first = add(first, scale(row.centerOfMass, row.mass));
  }
  // Own mass or first moment sum can overflow binary64.
  if (
    mass === Infinity ||
    Math.abs(first.x) === Infinity ||
    Math.abs(first.y) === Infinity ||
    Math.abs(first.z) === Infinity
  ) {
    issues.tell(
      "model.mass",
      "range",
      path,
      `Mass or first moment overflowed binary64.`,
      null,
    );
    return null;
  }
  const centerOfMass: IAutoMovieVector3 =
    rows.length === 1 ? { ...rows[0]!.centerOfMass } : scale(first, 1 / mass);
  const tensor: number[][] = preparePhysicalInertiaTensor(rows)(
    rows,
    centerOfMass,
  );
  // Own inertia tensor assembly can overflow binary64.
  if (
    tensor.some((line: number[]): boolean =>
      line.some((value: number): boolean => Math.abs(value) === Infinity),
    )
  ) {
    issues.tell(
      "model.mass",
      "range",
      path,
      `Inertia tensor overflowed binary64.`,
      null,
    );
    return null;
  }
  return {
    mass,
    centerOfMass,
    inertia: {
      xx: tensor[0]![0]!,
      yy: tensor[1]![1]!,
      zz: tensor[2]![2]!,
      xy: tensor[0]![1]!,
      xz: tensor[0]![2]!,
      yz: tensor[1]![2]!,
    },
  };
}
