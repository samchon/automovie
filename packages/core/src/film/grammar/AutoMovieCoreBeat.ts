import {
  IAutoMovieBeatEndState,
  IAutoMovieClip,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieResolveBeatProps,
} from "@automovie/interface";

import { foldRoot as foldRootImplementation } from "../../internal/beat-snapshot/foldRoot";
import { prepareBakedTransformFromClipsAt as prepareBakedTransformFromClipsAtImplementation } from "../../internal/beat-snapshot/prepareBakedTransformFromClipsAt";
import { resolveBeatSnapshot as resolveBeatSnapshotImplementation } from "../../internal/beat-snapshot/resolveBeatSnapshot";
import { placeTransformedPoint as placeTransformedPointImplementation } from "../../internal/film-shared/placeTransformedPoint";

/** Resolve a beat's opening, end and snapshot states. */
export namespace AutoMovieCoreBeat {
  /**
   * Sample the beat's resumable state at the exclusive end of the shot.
   *
   * Sample in scene order at `shot.duration`. Baked world motion retains custody and landing. Foot plants are carried when supplied. Throws as in {@link resolveBeatSnapshot}.
   *
   * @param props The compiled shot, its staged scene and motions, and the mount
   *   and plant facts to carry.
   * @returns One end state per scene node, in scene order.
   */
  export function resolveBeatEnd(
    props: IAutoMovieResolveBeatProps,
  ): IAutoMovieBeatEndState {
    return resolveBeatSnapshotImplementation(props, props.shot.duration);
  }

  /**
   * Sample the beat's resumable state at shot-local second zero.
   *
   * States follow scene order. Throws as in {@link resolveBeatSnapshot}.
   *
   * @param props The compiled shot, its staged scene and motions, and the mount
   *   and plant facts to carry.
   * @returns One opening state per scene node, in scene order.
   */
  export function resolveBeatOpening(
    props: IAutoMovieResolveBeatProps,
  ): IAutoMovieBeatEndState {
    return resolveBeatSnapshotImplementation(props, 0);
  }

  /**
   * Sample each node's resumable state at one shot-local instant.
   *
   * Actor clips and plants use seconds since performance start, clamped at zero. A complete baked world transform takes placement authority on the shot clock. Its velocity history starts at the performance offset. States retain mount and plant bindings in scene order.
   *
   * Duplicate motion IDs, performance nodes, mounts or plant entries and missing referenced motions throw.
   *
   * @param props The compiled shot, its staged scene and motions, and the mount
   *   and plant facts to carry.
   * @param instant Shot-local seconds to sample at.
   * @returns The beat id, the shot id, and one state per scene node.
   */
  export function resolveBeatSnapshot(
    props: IAutoMovieResolveBeatProps,
    instant: number,
  ): IAutoMovieBeatEndState {
    return resolveBeatSnapshotImplementation(props, instant);
  }

  /**
   * Compose the sampled pose root into the staged world transform.
   *
   * A null root returns the staged transform. Keep staged scale and discard root scale. Nonuniform staged scale can shear the drawn basis, so the returned TRS gives its rotation-then-scale reading.
   */
  export function foldRoot(
    base: IAutoMovieTransform,
    root: IAutoMovieTransform | null,
  ): IAutoMovieTransform {
    return foldRootImplementation(base, root);
  }

  /**
   * Bind a node's baked world transform to shot-local seconds.
   *
   * Each channel selects the latest started track, breaking ties in favour of the later clip. Returns `null` until both translation and rotation are available. Missing scale is unit, and callers retain any separate staged scale.
   */
  export function prepareBakedTransformFromClipsAt(
    clips: readonly IAutoMovieClip[],
    node: string,
  ): (t: number) => IAutoMovieTransform | null {
    return prepareBakedTransformFromClipsAtImplementation(clips, node);
  }

  /**
   * Apply scale, rotation, then translation to a local point.
   *
   * Rotation is used as supplied. A non-unit quaternion distorts the point.
   *
   * @param transform The transform to apply.
   * @param point The point in the transform's local frame.
   * @returns A new point in the parent frame.
   */
  export function placeTransformedPoint(
    transform: IAutoMovieTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return placeTransformedPointImplementation(transform, point);
  }
}
