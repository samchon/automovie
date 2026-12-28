import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { draftWindow } from "./draftWindow";

/**
 * Write each draft once as long as nothing is played behind it.
 *
 * The end of a leg asks for the movement of its last step again, and so does whoever looks for a touch in it.
 * What a draft reads is never changed in place, so the same objects give the same draft. The next one takes
 * its place.
 */
export function keepDraft(write: Draft): Draft {
  let last: IDrafted | null = null;
  return (timed, movement, loose, end, from) => {
    if (
      last !== null &&
      Object.is(last.from, from) && Object.is(last.end, end) &&
      last.pieces === movement.pieces &&
      last.loose.length === loose.length &&
      last.loose.every((one, index) => isSameRun(one, loose[index]!)) &&
      hasSameMembers(last.timed, timed)
    )
      return last.answer;
    const window = from === undefined || loose.length
      ? null
      : draftWindow(timed, movement.pieces, from);
    last = {
      from,
      timed,
      pieces: movement.pieces,
      loose,
      end,
      answer: window === null
        ? write(timed, movement, loose, end)
        : write(window.timed, { ...movement, pieces: window.pieces }, loose, end),
    };
    return last.answer;
  };
}

type Draft = (
  timed: AutoMovieKinematicsStepPlaying.ITimed,
  movement: AutoMovieKinematicsStepPlaying.IMovement,
  loose: readonly AutoMovieKinematicsLooseStopping.ILooseRun[],
  end?: number,
  from?: number,
) => IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null>;

/** A draft with what it was written from. */
interface IDrafted {
  readonly timed: AutoMovieKinematicsStepPlaying.ITimed;
  readonly pieces: AutoMovieKinematicsStepPlaying.IMovement["pieces"];
  readonly loose: readonly AutoMovieKinematicsLooseStopping.ILooseRun[];
  readonly end: number | undefined;
  readonly from: number | undefined;
  readonly answer: ReturnType<Draft>;
}

/** Whether two runs write the same. Their findings may have been placed since. */
function isSameRun(
  one: AutoMovieKinematicsLooseStopping.ILooseRun,
  other: AutoMovieKinematicsLooseStopping.ILooseRun,
): boolean {
  return one.loose === other.loose &&
    one.events === other.events &&
    one.opened === other.opened;
}

function hasSameMembers(
  one: AutoMovieKinematicsStepPlaying.ITimed,
  other: AutoMovieKinematicsStepPlaying.ITimed,
): boolean {
  if (one === other) return true;
  const names = Object.keys(
    one,
  ) as (keyof AutoMovieKinematicsStepPlaying.ITimed)[];
  return names.length === Object.keys(other).length &&
    names.every((name) => one[name] === other[name]);
}
