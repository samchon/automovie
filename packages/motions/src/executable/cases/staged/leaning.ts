import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { turnedBy } from "../../../internal/test/staging/turnedBy";

/** The attitude of a trunk or a hull by its degrees: first over to the side, then nose up, then round to the left. */
export function leaning({ pitch = 0, yaw = 0, roll = 0 }: leaning.IAngles): IAutoMovieQuaternion {
  const position = { x: 0, y: 0, z: 0 } as const;
  return [turnedBy("x", -pitch), turnedBy("z", roll)].reduce(
    (outer, inner) => AutoMovieGeometryRigidTransform.prepareCompose({ position, rotation: outer })({ position, rotation: inner }).rotation, turnedBy("y", yaw),
  );
}
export namespace leaning {
  /** Degrees: nose up, to the left, and over to the right side. */
  export interface IAngles {
    readonly pitch?: number;
    readonly yaw?: number;
    readonly roll?: number;
  }
}
