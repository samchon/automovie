import {
  IAutoMovieBeatEndActorState,
  IAutoMovieBeatEndFootPlant,
  IAutoMovieBeatEndState,
  IAutoMovieMotion,
  IAutoMovieMountBinding,
  IAutoMovieSceneNode,
  IAutoMovieShot,
  type IAutoMovieResolveBeatProps,
  type IAutoMovieStagedSet,
} from "@automovie/interface";

import type { IAuthoredMotion } from "./IAuthoredMotion";
import type { IBeatSnapshotContext } from "./IBeatSnapshotContext";
import type { IPerformanceEntry } from "./IPerformanceEntry";
import { actorAt } from "./actorAt";
import { translatedNodes } from "./translatedNodes";
import { ISampleClipSequence } from "../keyframes/clip-playback/ISampleClipSequence";
import { prepareSampleClipSequence } from "../keyframes/clip-playback/prepareSampleClipSequence";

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

  const objects: ISampleClipSequence =
    prepareSampleClipSequence(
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
