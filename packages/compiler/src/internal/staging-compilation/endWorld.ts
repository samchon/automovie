import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import type { IBegunLeg } from "./IBegunLeg";
import type { IEndedLeg } from "./IEndedLeg";
import type { IFinished } from "./IFinished";
import type { ILooseRun } from "./ILooseRun";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import { joinWorld } from "./joinWorld";
import { layRuns } from "./layRuns";
import { stopLoose } from "./stopLoose";

/**
 * End a movement that lacks some statements at a second.
 *
 * @param from The second from which on it was played, when it goes on from an earlier leg.
 * @param by The key of the moment that began the leg which it ends, or `null` at the begin of the staging.
 * @param write Writes a movement up to a second.
 */
export function endWorld(
  world: IWorld,
  begun: IBegunLeg | null,
  second: number,
  from: number,
  by: string | null,
  write: (
    timed: ITimed,
    movement: IMovement,
    loose: readonly ILooseRun[],
    end: number,
  ) => IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null>,
): IEndedLeg {
  const { timed } = world;
  const whole: IFinished = joinWorld(world, begun, from);
  const finished: IFinished = {
    ...whole,
    loose: stopLoose(
      timed,
      whole.movement,
      whole.loose,
      world.requests,
      second,
      by,
    ),
  };
  const stopped: readonly ILooseRun[] = finished.loose.flatMap(
    (course) => course.stopped,
  );
  let known: IAutoMovieStagedState | null | undefined;
  const state = (): IAutoMovieStagedState | null => {
    const { value } = write(
      timed,
      {
        ...finished.movement,
        pieces: layRuns(finished.movement.pieces, stopped),
      },
      stopped,
      second,
    );
    return value === null
      ? null
      : AutoMovieKinematicsMotionPlaying.state({ motion: value, second, side: "left" }).value;
  };
  return {
    timed,
    finished,
    open: new Set(),
    touches: world.touches,
    state: () => (known === undefined ? (known = state()) : known),
  };
}
