import {
  IAutoMovieBeatEndActorState,
  IAutoMovieBeatEndFootPlant,
  IAutoMovieBeatEndState,
  IAutoMovieClip,
  IAutoMovieMotion,
  IAutoMovieMountBinding,
  IAutoMovieSceneNode,
  IAutoMovieShot,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieResolveBeatProps,
  type IAutoMovieStagedSet,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";
import type { IAuthoredMotion } from "../internal/beat-snapshot/IAuthoredMotion";
import type { IBeatSnapshotContext } from "../internal/beat-snapshot/IBeatSnapshotContext";
import type { IPerformanceEntry } from "../internal/beat-snapshot/IPerformanceEntry";
import { actorAt } from "../internal/beat-snapshot/actorAt";
import { prepareBakedTransform } from "../internal/film-shared/prepareBakedTransform";
import { translatedNodes } from "../internal/beat-snapshot/translatedNodes";

/** Resolve a beat's opening, end and snapshot states. */
export namespace AutoMovieEngineBeat {
  /**
   * Sample the beat's resumable state at the exclusive end of the shot.
   *
   * Sample in scene order at `shot.duration`. Baked world motion retains custody and landing. Foot plants are carried when supplied. Throws as in {@link resolveBeatSnapshot}.
   */
  export function resolveBeatEnd(
    props: IAutoMovieResolveBeatProps,
  ): IAutoMovieBeatEndState {
    return resolveBeatSnapshot(props, props.shot.duration);
  }

  /**
   * Sample the beat's resumable state at shot-local second zero.
   *
   * States follow scene order. Throws as in {@link resolveBeatSnapshot}.
   */
  export function resolveBeatOpening(
    props: IAutoMovieResolveBeatProps,
  ): IAutoMovieBeatEndState {
    return resolveBeatSnapshot(props, 0);
  }

  /**
   * Sample each node's resumable state at one shot-local instant.
   *
   * Actor clips and plants use seconds since performance start, clamped at zero. A complete baked world transform takes placement authority on the shot clock. Its velocity history starts at the performance offset. States retain mount and plant bindings in scene order.
   *
   * Duplicate motion IDs, performance nodes, mounts or plant entries and missing referenced motions throw.
   */
  export function resolveBeatSnapshot(
    props: IAutoMovieResolveBeatProps,
    instant: number,
  ): IAutoMovieBeatEndState {
    const motionById: Map<string, IAuthoredMotion> =
      new Map();
    props.motions.forEach((motion: IAutoMovieMotion, index: number): void => {
      const existing: IAuthoredMotion | undefined = motionById.get(
        motion.id,
      );
      if (existing !== undefined)
        throw new Error(
          `motion "${motion.id}" is duplicated at props.motions[${index}].id; first declared at props.motions[${existing.index}].id`,
        );
      motionById.set(motion.id, { motion, index });
    });
    const performanceByNode: Map<string, IPerformanceEntry> = new Map();
    props.shot.performances.forEach(
      (
        performance: IAutoMovieShot["performances"][number],
        index: number,
      ): void => {
        const existing: IPerformanceEntry | undefined = performanceByNode.get(
          performance.node,
        );
        if (existing !== undefined)
          throw new Error(
            `performance for node "${performance.node}" is duplicated at props.shot.performances[${index}].node; first declared at props.shot.performances[${existing.index}].node`,
          );
        performanceByNode.set(performance.node, { performance, index });
      },
    );
    const mountByNode: Map<string, IAutoMovieMountBinding> = new Map();
    (props.mounts ?? []).forEach(
      (mount: IAutoMovieStagedSet.IMount, index: number): void => {
        if (mountByNode.has(mount.node))
          throw new Error(
            `mount for node "${mount.node}" is duplicated at props.mounts[${index}].node`,
          );
        mountByNode.set(mount.node, mount.binding);
      },
    );
    const plantsByNode: Map<string, readonly IAutoMovieBeatEndFootPlant[]> =
      new Map();
    (props.plants ?? []).forEach(
      (
        entry: { node: string; plants: readonly IAutoMovieBeatEndFootPlant[] },
        index: number,
      ): void => {
        if (plantsByNode.has(entry.node))
          throw new Error(
            `plants for node "${entry.node}" are duplicated at props.plants[${index}].node`,
          );
        plantsByNode.set(entry.node, entry.plants);
      },
    );

    const objects: AutoMovieEngineSequence.ISampleClipSequence =
      AutoMovieEngineSequence.prepareSampleClipSequence(
        props.shot.objectMotions,
      );
    const channels: ReturnType<typeof objects.sample> = objects.sample(instant);
    // Consecutive baked actors with the same velocity window share its sample.
    let sampledAt: number = instant;
    let sampledChannels: ReturnType<typeof objects.sample> = channels;
    const context: IBeatSnapshotContext = {
      instant,
      keys: objects.keys,
      channels,
      channelsAt: (time: number): ReturnType<typeof objects.sample> => {
        if (time !== sampledAt) {
          sampledChannels = objects.sample(time);
          sampledAt = time;
        }
        return sampledChannels;
      },
      bakedNodes: translatedNodes(props.shot.objectMotions),
      motionById,
      performanceByNode,
      mountByNode,
      plantsByNode,
    };
    return {
      beat: props.beat,
      shot: props.shot.id,
      actors: props.scene.nodes.map(
        (node: IAutoMovieSceneNode): IAutoMovieBeatEndActorState =>
          actorAt(context, node),
      ),
    };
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
    if (root === null) return base;
    return {
      translation: placeTransformedPoint(base, root.translation),
      rotation: AutoMovieEngineQuaternion.multiply(base.rotation, root.rotation),
      scale: base.scale,
    };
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
    const objects: AutoMovieEngineSequence.ISampleClipSequence =
      AutoMovieEngineSequence.prepareSampleClipSequence(clips);
    const baked: ReturnType<typeof prepareBakedTransform> =
      prepareBakedTransform(objects.keys, node);
    return (t: number): IAutoMovieTransform | null => baked(objects.sample(t));
  }

  /**
   * Apply scale, rotation, then translation to a local point.
   *
   * Rotation is used as supplied. A non-unit quaternion distorts the point.
   */
  export function placeTransformedPoint(
    transform: IAutoMovieTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      transform.translation,
      AutoMovieEngineQuaternion.rotateVector(transform.rotation, {
        x: point.x * transform.scale.x,
        y: point.y * transform.scale.y,
        z: point.z * transform.scale.z,
      }),
    );
  }
}
