import {
  IAutoMovieMotion,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { animatedBaseAt } from "./animatedBaseAt";
import type { IActorMovementOfProps } from "./IActorMovementOfProps";

/*
 * Read the actor clip under the staged facing, or null when neither drives
 * actor translation.
 */
export function actorMovementOf(
  props: IActorMovementOfProps,
  node: string,
  point: IAutoMovieVector3,
): ((seconds: number) => IAutoMovieVector3) | null {
  const motion: IAutoMovieMotion | undefined = props.motions[node];
  const facing: IAutoMovieQuaternion | undefined = props.rotations.get(node);
  return motion !== undefined && facing !== undefined
    ? animatedBaseAt(point, facing, motion)
    : null;
}
