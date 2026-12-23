import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { readPerformance } from "../takes/package/readPerformance";

/** The rigid shapes of a prop where they stand at the instant read. */
export interface IPlacedSolids {
  /** The colliders, in the prop's own frame. */
  shapes: readonly IAutoMoviePhysicalShape[];

  /** The prop's world frame. */
  pose: IAutoMovieRigidTransform;
}

/**
 * Bind the least signed distance from chosen segments of a performer to a prop,
 * collider to collider, negative inside it.
 *
 * @param compiler The session that played the take.
 * @param composition The composition that casts the performer.
 * @param subject The performer.
 * @param reads Whether a bone's colliders are read.
 * @returns The distance in metres for posed bones and a placed prop.
 *   It throws an AssertionError when no chosen bone carries a collider.
 */
export function prepareBodyPropDistance(
  compiler: AutoMovieCompiler,
  composition: IPlaygroundComposition,
  subject: string,
  reads: (bone: AutoMovieHumanoidBone) => boolean,
): (bones: IAutoMovieResolvedBones, prop: IPlacedSolids) => number {
  const place = readPerformance.prepareColliderPlacement(compiler, readPerformance.bodyOf(composition, subject), subject);
  return (bones: IAutoMovieResolvedBones, { shapes, pose }: IPlacedSolids): number => {
    let distance: number = Infinity;
    for (const segment of place(bones))
      if (reads(segment.bone))
        for (const shape of segment.shapes)
          for (const solid of shapes)
            distance = AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, solid)(
              segment.pose, pose, distance);
    assert(distance < Infinity, `the chosen parts of ${subject} and the prop have colliders`);
    return distance;
  };
}
