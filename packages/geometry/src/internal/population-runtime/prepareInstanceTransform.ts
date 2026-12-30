import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMoviePopulationMembers,
  IAutoMoviePopulationSlot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { IPopulationPreparedLayouts } from "../population-formation/IPopulationPreparedLayouts";
import { prepareFormationNormalRotation } from "../population-formation/prepareFormationNormalRotation";
import { preparePopulationHeading } from "../population-formation/preparePopulationHeading";
import { UP } from "../vectors/vector3/UP";
import { prepareSeededInstanceRotation } from "./prepareSeededInstanceRotation";
import { stableInterpolate } from "./stableInterpolate";

/** Promoted slots need the same rotation and scale as a member, without its appearance. */
export function prepareInstanceTransform(
  population: IAutoMoviePopulationMembers,
  prepared?: IPopulationPreparedLayouts,
): (
  slot: number,
  normal: IAutoMovieVector3 | null,
  stated: IAutoMovieExplicitInstanceTransform | undefined,
  uniform?: number,
) => Pick<IAutoMoviePopulationSlot, "rotation" | "scale3"> {
  const stand = prepareFormationNormalRotation(population);
  const heading = preparePopulationHeading(population, prepared);
  const yaw = heading === null ? null : AutoMovieGeometryQuaternion.prepareAxisAngle(UP);
  const turn = prepareSeededInstanceRotation(population);
  const { seed, variation } = population;
  return (slot, normal, stated, uniform) => {
    const upright: IAutoMovieQuaternion = stand(normal);
    const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(
        heading === null || yaw === null
          ? upright
          : AutoMovieGeometryQuaternion.multiply(upright, yaw(heading(slot))),
        stated?.rotation ?? turn(slot),
      ),
    );
    if (stated !== undefined) return { rotation, scale3: stated.scale };
    const axes = variation.scale3;
    if (axes === undefined) {
      const scale: number = uniform ?? stableInterpolate(
        variation.scale.min, variation.scale.max, seededValue(seed, slot, 0x7363616c),
      );
      return { rotation, scale3: { x: scale, y: scale, z: scale } };
    }
    return {
      rotation,
      scale3: {
        x: stableInterpolate(axes.min.x, axes.max.x, seededValue(seed, slot, 0x73637878)),
        y: stableInterpolate(axes.min.y, axes.max.y, seededValue(seed, slot, 0x73637979)),
        z: stableInterpolate(axes.min.z, axes.max.z, seededValue(seed, slot, 0x73637a7a)),
      },
    };
  };
}
