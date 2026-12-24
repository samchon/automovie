import {
  type AutoMovieGeometryFrameRuleOperations as Rule,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieRigMass,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IFrameScene } from "./IFrameScene";

const RADIAN: number = Math.PI / 180;

/**
 * Give a placed frame its velocity from the velocities of the links that move it.
 *
 * @returns `null` when a link that moves it has none.
 */
export function moveFrame(
  bodies: IFrameScene["bodies"],
  links: IFrameScene["links"],
  { sources, given }: Pick<Rule.IFramePlace, "sources" | "given">,
): Required<IAutoMovieStagingVelocity> | null {
  if (given === null) return null;
  const moved: Float64Array = given.slice();
  const twist: Float64Array = new Float64Array(6);
  const arm: Float64Array = new Float64Array(3);
  for (const { body, link, matrix } of sources) {
    const { frames, velocities }: AutoMovieKinematicsTreeSweep.ISweep = links[body]!;
    if (velocities === null) return null;
    if (link >= 0)
      for (let axis: number = 0; axis < 6; ++axis)
        twist[axis] = velocities[6 * link +
        axis]! * (axis < 3 ? 1 : RADIAN);
    else {
      // The centre of a mass moves with the mean of its links, each at its own centre.
      const { rig } = bodies[body]!;
      const masses: ReadonlyMap<string, IAutoMovieRigMass | null> = new Map(
        rig.rig.links.map(({ id, mass }) => [id, mass]),
      );
      let total: number = 0;
      twist.fill(0);
      rig.links.forEach(({ id }, number: number): void => {
        const { mass, centre }: IAutoMovieRigMass = masses.get(id)!;
        if (mass === 0) return;
        const at: number = 6 * number;
        AutoMovieGeometryRotationVectorOperations.turnVector(
          frames,
          7 * number + 3,
          centre.x,
          centre.y,
          centre.z,
          arm,
          0,
        );
        const [a, b, c] = [
          velocities[at + 3]! * RADIAN,
          velocities[at + 4]! * RADIAN,
          velocities[at + 5]! * RADIAN,
        ];
        twist[0] = twist[0]! + mass * (velocities[at]! + b * arm[2]! - c * arm[1]!);
        twist[1] = twist[1]! + mass * (velocities[at + 1]! + c * arm[0]! - a * arm[2]!);
        twist[2] = twist[2]! + mass * (velocities[at + 2]! + a * arm[1]! - b * arm[0]!);
        total += mass;
      });
      for (let axis: number = 0; axis < 3; ++axis)
        twist[axis] = twist[axis]! / total;
    }
    for (let row: number = 0; row < 6; ++row)
      for (let column: number = 0; column < 6; ++column)
        moved[row] = moved[row]! + matrix[6 * row +
        column]! * twist[column]!;
  }
  return {
    linear: { x: moved[0]!, y: moved[1]!, z: moved[2]! },
    angular: {
      x: moved[3]! / RADIAN,
      y: moved[4]! / RADIAN,
      z: moved[5]! / RADIAN,
    },
  };
}
