import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigJointBall,
} from "@automovie/interface";

/** The ball to which a coordinate of a swing or its twist belongs. No other joint has such a coordinate. */
export function ballOfSwing(
  { rig, links, coordinates }: IAutoMovieResolvedRig,
  coordinate: number,
): IAutoMovieRigJointBall {
  return rig.joints![links[coordinates[coordinate]!.link]!.joint]!.motion as IAutoMovieRigJointBall;
}
