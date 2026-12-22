import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Strip redundant interior keyframes from a sampled rigid-joint glTF animation
 * track while certifying that the worst-case object-space shell-point
 * displacement across every original sample remains within `toleranceMetres`
 * under linear translation and shortest-arc SLERP rotation interpolation.
 *
 * Preserves endpoints (`0` and `times.length - 1`) and any `pinnedIndices`
 * (e.g. editorial cuts or contact seams) verbatim.
 *
 * Source: `nfrechette/acl@8cd67970a1` (MIT),
 * `includes/acl/compression/impl/transform_metrics.h:40-120` and
 * `includes/acl/compression/impl/keyframe_stripping.h:40-130`.
 */
export function stripGltfTrackByShellError(input: {
  readonly times: readonly number[];
  readonly poses: readonly (readonly IAutoMovieRigidTransform[])[];
  readonly shellRadii: readonly number[];
  readonly toleranceMetres: number;
  readonly pinnedIndices?: readonly number[];
}): {
  readonly keptIndices: readonly number[];
  readonly times: readonly number[];
  readonly poses: readonly (readonly IAutoMovieRigidTransform[])[];
  readonly maxErrorMetres: number;
} {
  const { times, poses, shellRadii, toleranceMetres, pinnedIndices } = input;
  const result =
    AutoMovieGeometryKinematicsOperations.stripKeyframesByShellError(
      times,
      poses,
      shellRadii,
      toleranceMetres,
      (
        leftIndex: number,
        rightIndex: number,
        sampleTime: number,
      ): readonly IAutoMovieRigidTransform[] => {
        const t0: number = times[leftIndex]!;
        const t1: number = times[rightIndex]!;
        const span: number = t1 - t0;
        const alpha: number = span > 0 ? (sampleTime - t0) / span : 0;
        const p0: readonly IAutoMovieRigidTransform[] = poses[leftIndex]!;
        const p1: readonly IAutoMovieRigidTransform[] = poses[rightIndex]!;
        const out: IAutoMovieRigidTransform[] = new Array(p0.length);
        for (let b: number = 0; b < p0.length; ++b) {
          const a: IAutoMovieRigidTransform = p0[b]!;
          const c: IAutoMovieRigidTransform = p1[b]!;
          out[b] = {
            position: {
              x: a.position.x + (c.position.x - a.position.x) * alpha,
              y: a.position.y + (c.position.y - a.position.y) * alpha,
              z: a.position.z + (c.position.z - a.position.z) * alpha,
            },
            rotation: AutoMovieGeometryQuaternion.prepareSlerp(
              a.rotation,
              c.rotation,
            )(alpha),
          };
        }
        return out;
      },
      pinnedIndices === undefined ? undefined : { pinnedIndices },
    );

  return {
    keptIndices: result.keptIndices,
    times: result.keptIndices.map((idx: number): number => times[idx]!),
    poses: result.keptIndices.map(
      (idx: number): readonly IAutoMovieRigidTransform[] => poses[idx]!,
    ),
    maxErrorMetres: result.maxErrorMetres,
  };
}
