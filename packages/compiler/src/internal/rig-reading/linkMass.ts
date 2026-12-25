import {
  AutoMovieGeometryPhysicalInertiaTensor,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieRigMass,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Mass, centre and inertia matrix of parts that move as one, all stated in one frame.
 *
 * The centre is the mean of the centres by mass. Each inertia is turned into the
 * common axes and moved to that centre. No parts, or parts without mass, give 0.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the mass of a body from its shapes.
 */
export function linkMass(
  parts: readonly IAutoMovieCombinePhysicalMassProperties.IPart[],
): IAutoMovieRigMass {
  let mass: number = 0;
  let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const part of parts) {
    mass += part.mass;
    sum =
      AutoMovieGeometryVector3.add(sum, AutoMovieGeometryVector3.scale(part.centerOfMass, part.mass));
  }
  const centre: IAutoMovieVector3 = mass === 0
    ? { x: 0, y: 0, z: 0 }
    : AutoMovieGeometryVector3.scale(sum, 1 / mass);
  const [x, y, z] = AutoMovieGeometryPhysicalInertiaTensor.prepareCompute(parts)(
    parts,
    centre,
  ) as [
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  return {
    mass,
    centre,
    moments: { x: x[0], y: y[1], z: z[2] },
    products: { x: y[2], y: z[0], z: x[1] },
  };
}
