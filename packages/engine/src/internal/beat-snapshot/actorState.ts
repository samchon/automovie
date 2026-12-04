import {
  IAutoMovieBeatEndActorState,
  IAutoMovieMotion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineBeat } from "../../film/AutoMovieEngineBeat";
import { FORWARD } from "../../film/internal/FORWARD";
import type { IActorStateProps } from "./IActorStateProps";
import { gaitPhaseOf } from "./gaitPhaseOf";
import { plantsAtEnd } from "./plantsAtEnd";
import { rootVelocityOf } from "./rootVelocityOf";

/*
 * Assemble one actor's state from what actorAt resolved.
 */
export function actorState(props: IActorStateProps): IAutoMovieBeatEndActorState {
  const transform: IAutoMovieTransform =
    props.world !== null
      ? props.world.transform
      : AutoMovieEngineBeat.foldRoot(
          props.node.transform,
          props.pose?.root ?? null,
        );
  const gaitPhase: number | null =
    props.motion === null
      ? null
      : gaitPhaseOf(props.motion.clip, props.localTime);
  const source: IAutoMovieMotion | undefined = props.motion?.clip;
  const gaitPeriod: number | undefined =
    gaitPhase === null
      ? undefined
      : (source?.gaitCycle?.period ?? source?.duration);
  return {
    node: props.node.id,
    transform,
    facing: AutoMovieEngineQuaternion.rotateVector(transform.rotation, FORWARD),
    pose: props.pose === null ? null : { ...props.pose, root: null },
    motion: props.motion === null ? null : props.motion.id,
    time: props.localTime,
    gaitPhase,
    ...(gaitPeriod === undefined ? {} : { gaitPeriod }),
    // A baked child reads its carrier's world motion over its own active
    // performance window; any other actor's velocity is its clip root's.
    rootVelocity:
      props.world !== null
        ? props.world.rootVelocity
        : props.motion === null
          ? null
          : rootVelocityOf(props.node, props.motion.clip, props.localTime),
    footPlants: plantsAtEnd(props.plants, props.localTime),
    mount: props.mount,
  };
}
