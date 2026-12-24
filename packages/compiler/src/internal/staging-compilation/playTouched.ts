import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IFoundTouch } from "./IFoundTouch";
import type { IHappened } from "./IHappened";
import type { IPasses } from "./IPasses";
import type { IPlayedAside } from "./IPlayedAside";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import { TOUCHES_OF_BODY } from "./TOUCHES_OF_BODY";
import { appendTouches } from "./appendTouches";
import { bareTimed } from "./bareTimed";
import { coursesOfLegs } from "./coursesOfLegs";
import { findTouches } from "./findTouches";
import { finishedSeconds } from "./finishedSeconds";
import { restageTimed } from "./restageTimed";
import { silenceStatements } from "./silenceStatements";
import { writeMovement } from "./writeMovement";

/**
 * Play a movement that lacks some statements, with the touches that it has itself.
 *
 * Bodies may touch elsewhere in it than in the movement that asks for it, or not at all, so nothing of
 * that one's touches is taken over. It is played without any first, and again with those that it has
 * shown, until it shows no other ones. The declared seconds stand in every round.
 *
 * @param props.declared The staging at its seconds, with the touches of the movement that asks.
 * @param props.passes The services under the name of this movement.
 * @param props.silent Numbers of the statements that are left out.
 * @param props.happened What has touched in this very movement before.
 * @param props.play Plays the staging once, at the seconds that it has.
 */
export function playTouched(props: {
  readonly declared: ITimed;
  readonly passes: IPasses;
  readonly silent: ReadonlySet<number>;
  readonly happened: IHappened;
  readonly play: (timed: ITimed) => IAutoMovieStagingResult<IPlayedAside>;
}): IAutoMovieStagingResult<IWorld> {
  const { silent, happened: { second: begin } } = props;
  const bare: ITimed = {
    ...bareTimed(props.declared),
    passes: props.passes,
    tracks: [],
  };
  const silenced: IAutoMovieResolvedStaging = silenceStatements(
    bare.staging,
    silent,
  );
  let touches: readonly IFoundTouch[] = props.happened.touches;
  for (let round: number = 0;; ++round) {
    const laid: ReturnType<typeof appendTouches> = appendTouches(
      silenced,
      touches,
    );
    const { schedule } = bare;
    const timed: IAutoMovieStagingResult<ITimed> = restageTimed(
      {
        ...bare,
        touches: laid.touches,
        schedule: laid.seconds.length === 0
          ? schedule
          : {
              ...schedule,
              seconds: Float64Array.of(...schedule.seconds, ...laid.seconds),
            },
      },
      laid.staging,
    );
    if (!timed.success) return timed;
    const played: IAutoMovieStagingResult<IPlayedAside> = props.play(
      timed.value,
    );
    if (!played.success) return played;
    const { timed: own, movement, tracks, loose, done, distances } = played.value;
    const found: ReturnType<typeof findTouches> = findTouches(own, {
      pieces: movement.pieces,
      measured: distances.measured,
      touches,
      begin,
      ends: () => finishedSeconds(own, loose, done),
      write: () => writeMovement(own, movement, { part: "/touches", loose: loose.flatMap((
        { runs },
      ) => runs) }).value,
    });
    if (
      found.touches !== null &&
      round < TOUCHES_OF_BODY * silenced.bodies.length
    ) {
      ({ touches } = found);
      continue;
    }
    return {
      success: true,
      value: {
        timed: { ...timed.value, tracks },
        movement,
        loose: coursesOfLegs(timed.value, loose),
        requests: loose.map(({ request }) => request),
        touches,
        isOpen: found.touches !== null,
      },
    };
  }
}
