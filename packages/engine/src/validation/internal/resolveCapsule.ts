import {
  AutoMovieHumanoidBone,
  IAutoMovieCapsuleProxy,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { ISegment } from "./ISegment";

/*
 * Read admitted endpoint world positions from the sampled resolved map.
 *
 * ValidateCapsule's reachability gate supplies the non-null lookup premise.
 *
 * Missing endpoints are not fabricated; callers must have gated this capsule.
 *
 * The returned pair borrows positions and does not copy the body's radius.
 *
 * Two expected-constant map lookups and one wrapper allocation are required.
 *
 * A sampled FK map serves both endpoints without another solve.
 *
 * The wrapper is sample-local and no resolved map/body handle is retained.
 */
export function resolveCapsule(
  capsule: IAutoMovieCapsuleProxy,
  resolved: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieVector3>,
): ISegment {
  return {
    from: resolved.get(capsule.from)!,
    to: resolved.get(capsule.to)!,
  };
}
