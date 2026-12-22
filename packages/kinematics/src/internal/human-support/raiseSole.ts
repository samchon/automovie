import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IStanceFoot } from "../human-gait/IStanceFoot";

/**
 * Tilt a level sole over the point it bears on.
 *
 * @param props.point The heel, the ball over flat toes, or the tips of bent toes.
 * @param props.tilt Degrees that the heel is up, below zero where the ball is.
 * @param props.bend Degrees that the toes bend up from the sole.
 */
export function raiseSole(props: {
  foot: IStanceFoot;
  level: IAutoMovieRigidTransform;
  point: "heel" | "ball" | "toe";
  tilt: number;
  bend: number;
}): IAutoMovieRigidTransform {
  const { foot, level, point, tilt, bend } = props;
  const about: (degrees: number) => IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const rotation: IAutoMovieQuaternion = about(tilt);
  const hinge: IAutoMovieVector3 = point === "heel" ? foot.heel : foot.ball;
  // The toes stay flat until they bend no further, and then go up over their tips.
  const place: IAutoMovieVector3 = point === "toe"
    ? V.add(foot.toe, Q.rotateVector(about(tilt - bend), V.subtract(foot.ball, foot.toe))) : hinge;
  return Rigid.prepareCompose(level)({ rotation, position: V.subtract(place, Q.rotateVector(rotation, hinge)) });
}
