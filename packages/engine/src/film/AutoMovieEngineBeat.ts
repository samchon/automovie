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
   * The state a later beat resumes from: every scene actor at the exclusive end
   * of the compiled shot, `shot.duration` seconds in.
   *
   * Beyond where each actor stands and faces, the state is resumable: the gait
   * phase lets the next beat continue mid-stride, the root velocity lets it
   * keep momentum, the foot plants keep stance feet where they were (only when
   * `props.plants` carries the ground-IK output), and the mount binding keeps a
   * rider coupled without restating it. A prop the shot left in a hand or where
   * a throw landed ends at that baked transform, not at its staged spot.
   * `compileDefinedShot` returns it as the closing continuity, and
   * `validateFilmContinuity` compares it with the next beat's
   * {@link resolveBeatOpening}.
   *
   * Throws on duplicated motion ids, performance nodes, mounts or plant
   * entries, and on a motion reference `props.motions` does not supply.
   *
   * @param props The compiled shot, its staged scene and motions, and the mount
   *   and plant facts to carry.
   * @returns One end state per scene node, in scene order.
   */
  export function resolveBeatEnd(
    props: IAutoMovieResolveBeatProps,
  ): IAutoMovieBeatEndState {
    return resolveBeatSnapshot(props, props.shot.duration);
  }

  /**
   * Every scene actor at the shot's opening instant, `t = 0`, before any of its
   * motion has played: where each stands, faces and is coupled as the beat
   * begins.
   *
   * It has the shape of {@link resolveBeatEnd}'s state, so the gait phase, root
   * velocity and foot plants are the resumable fields at the opening. The
   * continuity check compares it with the previous beat's end state to catch a
   * cut that does not resume where that beat left off, a character who drifts
   * or a prop that disappears. `compileDefinedShot` returns it as the opening
   * continuity, overlaying a supplied previous beat's gait phase, root
   * velocity, foot plants and mount per actor.
   *
   * Throws on duplicated motion ids, performance nodes, mounts or plant
   * entries, and on a motion reference `props.motions` does not supply.
   *
   * @param props The compiled shot, its staged scene and motions, and the mount
   *   and plant facts to carry.
   * @returns One opening state per scene node, in scene order.
   */
  export function resolveBeatOpening(
    props: IAutoMovieResolveBeatProps,
  ): IAutoMovieBeatEndState {
    return resolveBeatSnapshot(props, 0);
  }

  /**
   * Every scene actor's resumable state at one shot-local instant, the one body
   * behind {@link resolveBeatOpening} (`instant = 0`) and {@link resolveBeatEnd}
   * (`instant = shot.duration`).
   *
   * Each node of `props.scene` yields one actor state, in scene order. A node
   * with a performance plays that performance's motion from its `startOffset`,
   * so its clip-local time is `max(0, instant - startOffset)`; any other node
   * plays its own `motion` at `instant`, or holds its staged pose when it has
   * none. The pose root is folded into the staged transform unless the shot's
   * object motions bake both a translation and a rotation for the node at that
   * time: a mounted rider, a grabbed prop, or a launched one then takes the
   * baked world transform and the baked trailing velocity instead, because the
   * shot left it in a hand or where it landed rather than at its staged spot.
   * Baked samples use the shot clock, but their velocity window begins no
   * earlier than the actor's performance start: a newly starting performance
   * has no trailing velocity history. Nodes without a performance use the
   * shot's zero boundary. The persistent mount binding and ground-IK plants are
   * carried through. Plant intervals are currently selected on the pose-local
   * clock; the production performer writes startOffset zero, where that clock
   * agrees with the shot. A supplied nonzero offset therefore shifts plant
   * selection without shifting baked object transforms.
   *
   * Throws when two motions share an id, two performances share a node, two
   * mounts or two plant entries name the same node, or a node or performance
   * names a motion that `props.motions` does not supply, because a snapshot
   * built from an ambiguous or missing input would hand the next beat a state
   * no shot produced.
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
   * Fold a sampled pose root into a node's staged placement, giving the world
   * transform the viewer draws the actor's root at.
   *
   * The root is node-local: its translation is placed by the whole staged
   * transform, scale then rotation then translation, and its rotation follows
   * the staged rotation. Root scale is dropped, as Engine FK and the viewer
   * drop it, so the result keeps the staged scale. A null root means
   * the actor stands at its staged base, and `base` itself is returned.
   *
   * The rotation is exact when the staged scale is uniform, which staging gives
   * every actor; under a non-uniform staged scale the drawn root basis is
   * sheared, and the returned rotation and scale are its rotation-then-scale
   * reading.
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
   * Prepare the resolution of a node's baked world transform from a sequence of object-motion
   * clips at shot-local instants, the way playback reads them.
   *
   * Channels are selected by {@link AutoMovieEngineSequence.prepareSampleClipSequence}: per channel, the track
   * whose first key started latest by `t` wins, ties going to the later clip,
   * and a track that has not started writes nothing. Translation and rotation
   * are therefore chosen independently, so disjoint producer clips compose and
   * a later coupling hands off from an earlier one.
   *
   * Returns `null` while no clip has started writing both the node's
   * translation and its rotation; the node then stands where its staged
   * placement and pose put it, which the caller supplies. Scale comes from an
   * authorized scale track, else it is unit: the engine's attach and launch
   * bakers write no scale, and the staged scale of a set piece is not known
   * here, so a caller that needs it reads it from the scene node.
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
   * Apply one TRS transform to a point: scale per axis, then rotate, then
   * translate, the order a renderer applies a node's transform in.
   *
   * Exported because the same arithmetic places a model's parts for measurement
   * in `computeModelRestExtent` and carries a measured model box out into the
   * world a camera frames it in through {@link nodeSubjectBox}. A second copy is
   * how the box a shot is graded against comes to disagree with the box it was
   * solved from. The rotation is used as given, so a non-unit quaternion
   * distorts the point rather than rotating it.
   *
   * @param transform The transform to apply.
   * @param point The point in the transform's local frame.
   * @returns A new point in the parent frame.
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
