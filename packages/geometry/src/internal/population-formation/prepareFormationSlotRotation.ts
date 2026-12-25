import type {
  IAutoMoviePopulationPlacement,
  IAutoMovieGroundQueryPoint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";
import { UP } from "../vectors/vector3/UP";
import { prepareReadGroundSample } from "../world-surface-height/prepareReadGroundSample";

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
  const upright: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle(
    UP,
  )(formation.facingDeg);
  const lean: number = formation.lean ?? 0;
  const ground: IAutoMoviePopulationPlacement["ground"] = formation.ground;
  if (lean === 0 || ground === undefined || ground.length === 0)
    return (): IAutoMovieQuaternion => ({ ...upright });
  const sample: ReturnType<typeof prepareReadGroundSample> =
    prepareReadGroundSample(ground);
  const front: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    upright,
    { x: 0, y: 0, z: 1 },
  );
  return (point: IAutoMovieGroundQueryPoint): IAutoMovieQuaternion => {
    const normal: IAutoMovieVector3 | null = sample(point)?.normal ?? null;
    if (normal === null) return { ...upright };
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({
      x: normal.x * lean,
      y: 1 + (normal.y - 1) * lean,
      z: normal.z * lean,
    });
    const forward: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.addScaled(
        front,
        up,
        -AutoMovieGeometryVector3.dot(front, up),
      ),
    );
    return quaternionFromBasis(
      AutoMovieGeometryVector3.cross(up, forward),
      up,
      forward,
    );
  };
}
