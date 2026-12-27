import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

/**
 * Find the link or the coordinate of a body that changes most between two states.
 *
 * All links are compared, because a body whose root stays can still jump with a
 * limb.
 *
 * @param component `rotation` in radians and `translation` in metres compare the
 *   links in the world, `values` the coordinates in their own units.
 * @param only Numbers of the links or coordinates to compare. Absent, all.
 * @returns Its number and the change. The number is -1 when nothing was compared.
 */
export function compareBodies(
  before: Pick<IAutoMovieStagedSamplePresent, "frames" | "values">,
  after: Pick<IAutoMovieStagedSamplePresent, "frames" | "values">,
  component: "rotation" | "translation" | "values",
  only?: readonly number[],
): { readonly number: number; readonly change: number } {
  const count: number = only?.length ??
    (component === "values" ? before.values.length : before.frames.length / 7);
  let number: number = -1;
  let change: number = 0;
  for (let n: number = 0; n < count; ++n) {
    const i: number = only ? only[n]! : n;
    const step: number = component === "values"
      ? Math.abs(after.values[i]! - before.values[i]!)
      : between(
          AutoMovieKinematicsStagedSampling.linkFrame(before, i),
          AutoMovieKinematicsStagedSampling.linkFrame(after, i),
        );
    if (number !== -1 && step <= change) continue;
    number = i;
    change = step;
  }
  return { number, change };

  function between(
    a: IAutoMovieRigidTransform,
    b: IAutoMovieRigidTransform,
  ): number {
    return component === "rotation"
      ? AutoMovieGeometryQuaternion.angleAfterNormalize(a.rotation, b.rotation)
      : AutoMovieGeometryVector3.distance(a.position, b.position);
  }
}
