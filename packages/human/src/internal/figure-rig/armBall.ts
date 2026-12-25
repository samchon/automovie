import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigJointBall,
} from "@automovie/interface";

import { restAngle } from "./restAngle";

/**
 * The frame, the axis and the side of the ball of an upper arm.
 *
 * `x` raises the hanging arm forward, `y` toward the right of the figure, and `twist` turns it
 * about the way to the elbow.
 */
export function armBall(side: "left" | "right"): IArmBall {
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  return {
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
      restAngle(`${side}UpperArm`, "abduction"),
    ),
    axis: { x: sign, y: 0, z: 0 },
    side: { x: 0, y: -sign, z: 0 },
  };
}

/** How the ball of an upper arm lies on the part that carries it. */
interface IArmBall extends Pick<IAutoMovieRigJointBall, "axis" | "side"> {
  /** Turn from the T-pose to the hanging arm, whose clinical angles are 0. */
  readonly rotation: IAutoMovieQuaternion;
}
