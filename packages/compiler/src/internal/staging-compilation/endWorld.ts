import type { IAutoMovieStagedMotion, IAutoMovieStagedState, IAutoMovieStagingResult } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import type { IBegunLeg } from "./IBegunLeg";
import type { IEndedLeg } from "./IEndedLeg";
import type { IFinished } from "./IFinished";
import type { ILooseRun } from "./ILooseRun";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import { joinWorld } from "./joinWorld";

/**
 * End a movement that lacks some statements at a second.
 *
 * @param from The second from which on it was played, when it goes on from an earlier leg.
 * @param write Writes a movement up to a second.
 */
export function endWorld(
  world: IWorld,
  begun: IBegunLeg | null,
  second: number,
  from: number,
  write: (timed: ITimed, movement: IMovement, loose: readonly ILooseRun[], end: number) => IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null>,
): IEndedLeg {
  const { timed } = world;
  const finished: IFinished = joinWorld(world, begun, from);
  let known: IAutoMovieStagedState | null | undefined;
  const state = (): IAutoMovieStagedState | null => {
    const { value } = write(timed, finished.movement, [], second);
    return value === null ? null : AutoMovieKinematicsMotionPlaying.state({ motion: value, second, side: "left" }).value;
  };
  return { timed, finished, open: new Set(), state: () => (known === undefined ? (known = state()) : known) };
}
