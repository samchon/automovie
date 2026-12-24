import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPose } from "@automovie/interface";

const RADIAN: number = Math.PI / 180;

/** Let every body that has rates go on with them for some seconds, without any limit. */
export function driftPose(
  pose: IAutoMovieResolvedPose,
  seconds: number,
): IAutoMovieResolvedPose {
  const { turnOfVector, multiplyTurns } = AutoMovieGeometryRotationVectorOperations;
  return {
    bodies: pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const { velocity, rates, root, values } = one;
      if (velocity === null || rates === null) return one;
      const { linear, angular } = velocity;
      const { position, rotation } = root;
      const turn: Float64Array = new Float64Array(4);
      const angle: number = seconds * RADIAN;
      turnOfVector(
        angular.x * angle,
        angular.y * angle,
        angular.z * angle,
        turn,
        0,
      );
      multiplyTurns(
        turn,
        0,
        [rotation.x, rotation.y, rotation.z, rotation.w],
        0,
        turn,
        0,
      );
      return {
        ...one,
        root: {
          position: {
            x: position.x + seconds * linear.x,
            y: position.y + seconds * linear.y,
            z: position.z + seconds * linear.z,
          },
          rotation: { x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! },
        },
        values: values.map(
          (value: number, coordinate: number): number => value + seconds * rates[coordinate]!,
        ),
      };
    }),
  };
}
