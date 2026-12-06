import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare the point a leg's knee bends toward.
 *
 * The point lies ahead over the foot's heading from where the knee rests
 * under the root.
 *
 * @param body The body.
 * @param side The leg.
 * @returns The reader of the point, world metres, by the lowered root, world
 *   metres, the pelvis's heading, degrees, and the foot's heading, degrees.
 */
export function prepareStaggerKneePole(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
): (
  root: IAutoMovieVector3,
  yaw: number,
  heading: number,
) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg
    ]!;
  return (
    root: IAutoMovieVector3,
    yaw: number,
    heading: number,
  ): IAutoMovieVector3 => {
    const pelvis: number = (yaw * Math.PI) / 180;
    const foot: number = (heading * Math.PI) / 180;
    const cosine: number = Math.cos(pelvis);
    const sine: number = Math.sin(pelvis);
    return {
      x: root.x + rest.x * cosine + rest.z * sine + Math.sin(foot),
      y: root.y + rest.y,
      z: root.z - rest.x * sine + rest.z * cosine + Math.cos(foot),
    };
  };
}
