import {
  IAutoMovieBeatEndActorState,
  IAutoMovieSceneNode,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareBakedTransform } from "../film-shared/prepareBakedTransform";
import type { IActorStateProps } from "./IActorStateProps";
import type { IAuthoredMotion } from "./IAuthoredMotion";
import type { IBeatSnapshotContext } from "./IBeatSnapshotContext";
import type { IIdentifiedClip } from "./IIdentifiedClip";
import type { IPerformanceEntry } from "./IPerformanceEntry";
import type { IWorldOverride } from "./IWorldOverride";
import { actorState } from "./actorState";
import { prepareBakedVelocity } from "./prepareBakedVelocity";
import { prepareRootVelocityOf } from "./prepareRootVelocityOf";

/** Bind one actor to its authored motion and shot channel order. */
export function prepareActorAt(
  context: Omit<IBeatSnapshotContext, "instant" | "channels" | "channelsAt">,
  node: IAutoMovieSceneNode,
): (
  frame: Pick<IBeatSnapshotContext, "instant" | "channels" | "channelsAt">,
) => IAutoMovieBeatEndActorState {
  const performed: IPerformanceEntry | undefined = context.performanceByNode.get(
    node.id,
  );
  const motionId: string | null =
    performed === undefined ? node.motion : performed.performance.motion;
  const motion: IAuthoredMotion | undefined =
    motionId === null ? undefined : context.motionById.get(motionId);
  if (motionId !== null && motion === undefined)
    throw new Error(`motion "${motionId}" was not provided`);
  const identified: IIdentifiedClip | null = motion === undefined
    ? null
    : {
        id: motion.motion.id,
        clip: motion.motion,
        velocity: prepareRootVelocityOf(node, motion),
      };
  const baked: boolean = context.bakedNodes.has(node.id);
  const transformAt: ReturnType<typeof prepareBakedTransform> | null =
    baked ? prepareBakedTransform(context.keys, node.id) : null;
  const velocityAt: ReturnType<typeof prepareBakedVelocity> | null =
    baked ? prepareBakedVelocity(context.keys, node.id) : null;
  const start: number = Math.max(0, performed?.performance.startOffset ?? 0);
  const mount: IActorStateProps["mount"] = context.mountByNode.get(node.id) ??
    null;
  const plants: IActorStateProps["plants"] = context.plantsByNode.get(node.id);
  return ({
    instant,
    channels,
    channelsAt,
  }: Pick<IBeatSnapshotContext, "instant" | "channels" | "channelsAt">): IAutoMovieBeatEndActorState => {
    const localTime: number = performed === undefined
      ? instant
      : Math.max(0, instant - performed.performance.startOffset);
    const transform: IAutoMovieTransform | null = transformAt?.(channels) ??
      null;
    const world: IWorldOverride | null = transform === null
      ? null
      : {
          transform,
          rootVelocity: velocityAt!(channels, channelsAt, instant, start),
        };
    return actorState({
      node,
      motion: identified,
      localTime,
      pose: motion === undefined ? node.pose : motion.sample(localTime),
      mount,
      plants,
      world,
    });
  };
}
