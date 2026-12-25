import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigJointBall,
  IAutoMovieRigJointMotion,
} from "@automovie/interface";

/** The ball that a coordinate belongs to. */
export function ballOf(
  { rig, links, coordinates }: Pick<IAutoMovieResolvedRig, "rig" | "links" | "coordinates">,
  coordinate: number,
): IAutoMovieRigJointBall {
  const { of, link } = coordinates[coordinate]!;
  const motion: IAutoMovieRigJointMotion = rig.joints![links[link]!.joint]!.motion;
  if (motion.type !== "ball") throw new Error(`The joint ${of} is no ball.`);
  return motion;
}
