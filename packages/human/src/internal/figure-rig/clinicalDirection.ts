import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";

/** The direction about which a joint turns as its clinical value rises. */
export function clinicalDirection(
  bone: string,
  name: ClinicalAxis,
  basis: IHumanJointAxes,
): IAutoMovieVector3 {
  const sign: number = HUMANOID_REST_FRAMES[bone]?.[name]?.sign ?? 1;
  const { x, y, z } = AutoMovieGeometryVector3.normalize(basis[name]);
  // Adding 0 leaves no negative zero, which would be another content.
  return { x: sign * x + 0, y: sign * y + 0, z: sign * z + 0 };
}
