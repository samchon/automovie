import type {
  IAutoMovieGroundQueryPoint,
  IAutoMoviePopulationPlacement,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareReadGroundSample } from "../world-surface-height/prepareReadGroundSample";
import { prepareFormationNormalRotation } from "./prepareFormationNormalRotation";

/**
 * Prepare the rotation of a member standing at a world point.
 *
 * Its up axis lies between the vertical and the ground's normal by the unit's
 * `lean`, and its front keeps the unit's heading. It stands upright over no
 * ground and where the ground has no normal.
 */
export function prepareFormationSlotRotation(
  formation: Pick<IAutoMoviePopulationPlacement, "facingDeg" | "lean" | "ground">,
): (point: IAutoMovieGroundQueryPoint) => IAutoMovieQuaternion {
  const rotate = prepareFormationNormalRotation(formation);
  if ((formation.lean ?? 0) === 0) return () => rotate(null);
  const { ground } = formation;
  if (ground === undefined || ground.every((surface) => surface.height.kind === "constant"))
    return () => rotate(null);
  const sample = prepareReadGroundSample(ground);
  return (point) => rotate(sample(point)?.normal ?? null);
}
