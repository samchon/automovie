import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { add } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { multiply } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";

export function preparePhysicalShapeContactFeatureAtBand(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
  direction: IAutoMovieVector3,
  band: number,
) => IAutoMovieVector3[] {
  // The core's points in the shape's frame; a sphere's is its centre.
  let locals: readonly IAutoMovieVector3[] | undefined;
  let radius: number = 0;
  if (shape.kind === "sphere") radius = shape.radius;
  else if (shape.kind === "capsule") {
    locals = [
      { x: 0, y: shape.halfLength, z: 0 },
      { x: 0, y: -shape.halfLength, z: 0 },
    ];
    radius = shape.radius;
  } else if (shape.kind === "box") {
    const { halfExtents } = shape;
    locals = [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((y) =>
        [-1, 1].map(
          (z): IAutoMovieVector3 => ({
            x: x * halfExtents.x,
            y: y * halfExtents.y,
            z: z * halfExtents.z,
          }),
        ),
      ),
    );
  } else if (shape.kind === "hull") locals = shape.points;
  else {
    shape satisfies never;
    throw new Error("Unknown physical shape kind");
  }
  const { transform } = shape;
  const swept: number = radius;
  const points: readonly IAutoMovieVector3[] | undefined = locals;
  return (
    pose: IAutoMovieRigidTransform,
    direction: IAutoMovieVector3,
    band: number,
  ): IAutoMovieVector3[] => {
    const rotation: IAutoMovieQuaternion = multiply(
      pose.rotation,
      transform.rotation,
    );
    const centre: IAutoMovieVector3 = add(
      pose.position,
      rotateVector(
        pose.rotation,
        transform.position,
      ),
    );
    const core: IAutoMovieVector3[] =
      points === undefined
        ? [centre]
        : points.map((local: IAutoMovieVector3): IAutoMovieVector3 =>
            add(
              centre,
              rotateVector(rotation, local),
            ),
          );
    const levels: number[] = core.map((point): number =>
      dot(point, direction),
    );
    const reach: number = Math.max(...levels);
    const widened: IAutoMovieVector3 = scale(
      direction,
      swept,
    );
    return core
      .filter(
        (_point: IAutoMovieVector3, index: number): boolean =>
          levels[index]! >= reach - band,
      )
      .map(
        (p: IAutoMovieVector3): IAutoMovieVector3 =>
          add(p, widened),
      );
  };
}
