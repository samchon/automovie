import type {
  IAutoMovieStagedMotion,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type {
  AutoMovieKinematicsLooseStopping,
  AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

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
    const window = from === undefined || loose.length ? null : draftWindow(timed, movement.pieces, from);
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
  const names = Object.keys(one) as (keyof AutoMovieKinematicsStepPlaying.ITimed)[];
  return names.length === Object.keys(other).length &&
    names.every((name) => one[name] === other[name]);
}

/**
 * For a forward decision keep the complete piece to the left of the begin
 * and every later one. A common seam lets the writer omit older whole
 * pieces without cutting a polynomial or changing the side at the question.
 * Anything that can read earlier than that keeps the whole draft.
 */
export function draftWindow(
  timed: AutoMovieKinematicsStepPlaying.ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  from: number,
): { timed: AutoMovieKinematicsStepPlaying.ITimed; pieces: readonly IAutoMovieResolvedPieces[] } | null {
  const { staging, schedule, reads } = timed;
  const first = schedule.seconds[0]!;
  if (!(from > first) || !pieces.length || timed.tracks.length || timed.touches?.length ||
    timed.struck?.size || timed.holders.some(({ holder }) => holder !== -1) ||
    staging.bodies.some(({ rig, layers, start }) => rig.rig.loose?.length || layers?.length || start?.loose) ||
    reads.statements.some((read) => read.values.length) ||
    staging.statements.some(({ frames, statement }) =>
      frames.some((frame) => frame.type !== "fixed") ||
      statement.type === "relation" || statement.type === "lock" || statement.type === "replace")) return null;
  let seam = from;
  for (const { interval, holder, parted } of pieces) {
    if (holder !== -1 || parted?.length) return null;
    if (interval.start < from && interval.end >= from) seam = Math.min(seam, interval.start);
  }
  if (seam <= first || seam === from) return null;
  const present = new Set<number>();
  const kept: IAutoMovieResolvedPieces[] = [];
  for (const piece of pieces) {
    if (piece.interval.end <= seam) continue;
    if (piece.interval.start < seam) return null;
    if (piece.interval.start === seam) present.add(piece.body);
    kept.push(piece);
  }
  if (kept.length === pieces.length || staging.bodies.some(({ from: begin, to }, body) =>
    schedule.seconds[begin]! < seam && (schedule.seconds[to]! <= seam || !present.has(body)))) return null;
  const seconds = schedule.seconds.slice();
  seconds[0] = seam;
  return { timed: { ...timed, schedule: { ...schedule, seconds } }, pieces: kept };
}
