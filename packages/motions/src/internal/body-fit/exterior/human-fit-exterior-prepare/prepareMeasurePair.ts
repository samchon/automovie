import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanFitExteriorPair } from "../IHumanFitExteriorPair";
import type { IObstacle } from "./IObstacle";
import type { MeasurePair } from "./MeasurePair";

/**
 * Read one exact signed witness for both ordinary and designated pairs.
 */
export function prepareMeasurePair(
  bone: AutoMovieHumanoidBone,
  shape: IAutoMoviePhysicalShape,
  s: number,
  i: number,
  obstacle: IObstacle,
  clearance?: number,
): MeasurePair {
  const fixed: Omit<IHumanFitExteriorPair, "contact"> = {
    key: `exterior:${s}:${i}:${obstacle.index}`,
    segment: s,
    bone,
    subject: obstacle.subject,
    part: obstacle.part,
    ...(clearance === undefined ? {} : { clearance }),
  };
  const contact: ReturnType<typeof AutoMovieEnginePhysics.prepareShapePairContact> =
    AutoMovieEnginePhysics.prepareShapePairContact(shape, obstacle.shape);
  return (pose: IAutoMovieRigidTransform): IHumanFitExteriorPair => ({
    ...fixed,
    contact: contact(pose, obstacle.pose),
  });
}
