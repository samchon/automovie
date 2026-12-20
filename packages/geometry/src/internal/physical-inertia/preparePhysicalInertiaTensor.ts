import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicalInertiaTensor } from "../../physics/dynamics/AutoMovieGeometryPhysicalInertiaTensor";
import type { IPhysicalInertiaEntries } from "./IPhysicalInertiaEntries";
import { preparePhysicalPrincipalInertia } from "./preparePhysicalPrincipalInertia";
import { readPhysicalParallelAxisInertia } from "./readPhysicalParallelAxisInertia";

/** Prepare the summed inertia tensor of rigid parts about one point. */
export function preparePhysicalInertiaTensor(
  parts: readonly AutoMovieGeometryPhysicalInertiaTensor.IMass[],
): (
  placed: readonly AutoMovieGeometryPhysicalInertiaTensor.IPlacement[],
  about: IAutoMovieVector3,
) => number[][] {
  const prepared: {
    mass: number;
    turn: ReturnType<typeof preparePhysicalPrincipalInertia>;
  }[] = parts.map((part) => ({
    mass: part.mass,
    turn: preparePhysicalPrincipalInertia(part),
  }));
  return (
    placed: readonly AutoMovieGeometryPhysicalInertiaTensor.IPlacement[],
    about: IAutoMovieVector3,
  ): number[][] => {
    const tensor: number[][] = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    for (const [i, { mass, turn }] of prepared.entries()) {
      const {
        centerOfMass,
        inertiaRotation,
      }: AutoMovieGeometryPhysicalInertiaTensor.IPlacement = placed[i]!;
      const own: IPhysicalInertiaEntries = turn(inertiaRotation);
      const moved: IPhysicalInertiaEntries = readPhysicalParallelAxisInertia(
        mass,
        centerOfMass,
        about,
      );
      for (let k: number = 0; k < 9; k++)
        tensor[Math.floor(k / 3)]![k % 3]! += own[k]! + moved[k]!;
    }
    return tensor;
  };
}
