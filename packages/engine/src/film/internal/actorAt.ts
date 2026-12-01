import {
  IAutoMovieBeatEndActorState,
  IAutoMovieSceneNode,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { actorState } from "./actorState";
import { bakedTransformFromChannels } from "./bakedTransformFromChannels";
import { bakedVelocity } from "./bakedVelocity";
import type { IActorAtMotion } from "./IActorAtMotion";
import type { IPerformanceEntry } from "./IPerformanceEntry";
import type { IResolveBeatSnapshotResolveContext } from "./IResolveBeatSnapshotResolveContext";
import type { IWorldOverride } from "./IWorldOverride";

/*
 * One scene actor's state: sampled when it plays a motion, held otherwise.
 */
export function actorAt(
  context: IResolveBeatSnapshotResolveContext,
  node: IAutoMovieSceneNode,
): IAutoMovieBeatEndActorState {
  const performed: IPerformanceEntry | undefined =
    context.performanceByNode.get(node.id);
  const motionId: string | null =
    performed === undefined ? node.motion : performed.performance.motion;
  const localTime: number =
    performed === undefined
      ? context.instant
      : Math.max(0, context.instant - performed.performance.startOffset);
  const bakedTransform: IAutoMovieTransform | null = context.bakedNodes.has(
    node.id,
  )
    ? bakedTransformFromChannels(context.channelsAt(context.instant), node.id)
    : null;
  const world: IWorldOverride | null =
    bakedTransform === null
      ? null
      : {
          transform: bakedTransform,
          rootVelocity: bakedVelocity(
            context.channelsAt,
            node.id,
            context.instant,
            Math.max(0, performed?.performance.startOffset ?? 0),
          ),
        };
  const motion: IActorAtMotion | undefined =
    motionId === null ? undefined : context.motionById.get(motionId);
  if (motionId !== null && motion === undefined)
    throw new Error(`motion "${motionId}" was not provided`);
  return actorState({
    node,
    motion:
      motionId === null || motion === undefined
        ? null
        : { id: motionId, clip: motion.motion },
    localTime,
    pose:
      motion === undefined
        ? node.pose
        : AutoMovieEngineMotionSampling.samplePose(motion.motion, localTime),
    mount: context.mountByNode.get(node.id) ?? null,
    plants: context.plantsByNode.get(node.id),
    world,
  });
}
