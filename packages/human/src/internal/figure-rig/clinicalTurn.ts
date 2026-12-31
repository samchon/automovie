import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import { DEFAULT_JOINT_AXES } from "../humanoid-rom/DEFAULT_JOINT_AXES";
import { HUMANOID_JOINT_AXES } from "../humanoid-rom/HUMANOID_JOINT_AXES";
import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";
import { clinicalOrder } from "./clinicalOrder";

/** Turn of a joint from the T-pose by its clinical angles, degrees. An angle that is not given stays as it is at rest. */
export function clinicalTurn(
  bone: string,
  angles: Readonly<Partial<Record<ClinicalAxis, number>>>,
): IAutoMovieQuaternion {
  const axes = HUMANOID_JOINT_AXES[bone] ?? DEFAULT_JOINT_AXES;
  return clinicalOrder(axes).reduce(
    (turn: IAutoMovieQuaternion, name): IAutoMovieQuaternion => {
      const angle: number | undefined = angles[name];
      if (angle === undefined) return turn;
      const { sign = 1, neutral = 0 } = HUMANOID_REST_FRAMES[bone]?.[name] ?? {};
      return AutoMovieGeometryQuaternion.multiply(
        turn,
        AutoMovieGeometryQuaternion.prepareAxisAngle(AutoMovieGeometryVector3.normalize(axes[name]))((angle - neutral) / sign),
      );
    },
    AutoMovieGeometryQuaternion.identity(),
  );
}
