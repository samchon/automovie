import type {
  IAutoMovieCompiledModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalInertiaTensor } from "../../physical-inertia/preparePhysicalInertiaTensor";
import type { IModelBody } from "../IModelBody";
import { averageModelPoints } from "./averageModelPoints";

/**
 * Combine bodies by the parallel-axis theorem.
 *
 * Follows `mjCBody::InertiaFromGeom` of MuJoCo `da8449a12f`
 * (`src/user/user_objects.cc`) and `MassProperties::from_compound` of Parry
 * `b3c3584ce9` (`src/mass_properties/mass_properties_compound.rs`).
 *
 * @param mass The bodies' total, kilograms.
 * @throws {Error} If the total is not positive and finite.
 */
export function combineModelBodies(
  bodies: readonly IModelBody[],
  mass: number,
): IAutoMovieCompiledModel.IMassProperties {
  if (!(mass > 0 && mass < Infinity))
    throw new Error(`the whole model weighs ${mass} kg`);
  const centerOfMass: IAutoMovieVector3 = averageModelPoints(
    bodies.map((body: IModelBody) => [body.centerOfMass, body.mass]),
    mass,
  );
  const tensor: number[][] = preparePhysicalInertiaTensor(bodies)(
    bodies,
    centerOfMass,
  );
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
