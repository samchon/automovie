import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalInertiaTensor } from "../../physics/AutoMovieEnginePhysicalInertiaTensor";
import type { IPhysicalInertiaEntries } from "./IPhysicalInertiaEntries";
import { preparePhysicalPrincipalInertia } from "./preparePhysicalPrincipalInertia";
import { readPhysicalParallelAxisInertia } from "./readPhysicalParallelAxisInertia";

/** Prepare the summed inertia tensor of rigid parts about one point. */
export function preparePhysicalInertiaTensor(
  parts: readonly AutoMovieEnginePhysicalInertiaTensor.IMass[],
): (
  placed: readonly AutoMovieEnginePhysicalInertiaTensor.IPlacement[],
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
    placed: readonly AutoMovieEnginePhysicalInertiaTensor.IPlacement[],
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
      }: AutoMovieEnginePhysicalInertiaTensor.IPlacement = placed[i]!;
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
