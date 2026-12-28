import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import { AutoMovieKinematicsMovementJoining } from "../../services/AutoMovieKinematicsMovementJoining";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IFinished } from "./IFinished";

/**
 * Put the movement of a leg behind the one that was finished before it.
 *
 * Only what the leg gives for the bodies that begin in it is taken, and only from its second on. So
 * the curves before it keep their bits, and so does every body that nothing concerned.
 *
 * @param front The finished movement, ended at the second for the bodies that begin there.
 * @param behind What the leg gives, for all bodies.
 * @param bodies Numbers of the bodies that begin in it.
 */
export function joinFinished(props: {
  readonly front: IFinished;
  readonly behind: IFinished;
  readonly timed: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "reads">;
  readonly bodies: ReadonlySet<number>;
  readonly second: number;
}): IFinished {
  const { front, behind, timed, bodies, second } = props;
  const isOfBegun = (statement: number): boolean => timed.reads.statements[statement]!.changes.some(
    (body) => bodies.has(body),
  );
  const taken: ReadonlySet<string> = new Set(
    front.held.map((one) => `${one.statement}/${one.second}`),
  );
  return {
    movement: joinMovement(),
    loose: [...front.loose, ...behind.loose.filter(({ runs }) => runs.length > 0)],
    held: [
      ...front.held,
      ...behind.held.filter((one) => second <= one.second && isOfBegun(one.statement) && !taken.has(`${one.statement}/${one.second}`)),
    ].sort((a, b) => a.second - b.second || a.statement - b.statement),
    rounds: [...front.rounds, ...behind.rounds],
    assumed: distinct([...front.assumed, ...behind.assumed]),
    untested: distinct([...front.untested, ...behind.untested]),
    violations: [...front.violations, ...behind.violations],
    told: [...front.told, ...behind.told],
  };

  function joinMovement(): AutoMovieKinematicsStepPlaying.IMovement {
    const [before, after]: readonly [AutoMovieKinematicsStepPlaying.IMovement, AutoMovieKinematicsStepPlaying.IMovement] = [
      front.movement,
      behind.movement,
    ];
    const moves = (
      one: { readonly targets: AutoMovieKinematicsStepPlaying.IMovement["moved"][number]["targets"] },
    ): readonly string[] =>
      one.targets.map(({ statement, target }) => `${statement}/${target}`);
    const anew: ReadonlySet<string> = new Set(after.moved.flatMap(moves));
    return {
      ...after,
      stated: joinEntries(before.stated, cut(after.stated)),
      led: joinLed([...before.led, ...after.led.flatMap(shorten)]),
      taken: [...before.taken, ...after.taken.filter((one) => bodies.has(one.body) && second <= one.second)],
      corrections: [...before.corrections, ...cut(after.corrections)],
      raised: [...before.raised, ...cut(after.raised)],
      moved: [...before.moved.filter((one) => !moves(one).some((name) => anew.has(name))), ...after.moved],
      // A mass counts its powers from its begin, so one that begins in the leg is taken as it is.
      masses: [...before.masses, ...after.masses.filter((one) => second < one.interval.end && one.bodies.some((
        body,
      ) => bodies.has(body)))],
      pieces: joinEntries(before.pieces, cut(after.pieces)),
    };
  }

  /** The entries of the bodies that begin in the leg, from its second on. */
  function cut(
    pieces: readonly IAutoMovieResolvedPieces[],
  ): readonly IAutoMovieResolvedPieces[] {
    return pieces.flatMap((one) =>
      shorten(one).map(({ interval }) =>
        AutoMovieKinematicsMovementJoining.cut(one, interval),
      ),
    );
  }

  function shorten<Entry extends { readonly body: number; readonly interval: IAutoMovieMotionInterval }>(
    one: Entry,
  ): readonly Entry[] {
    const { start, end } = one.interval;
    // A body that exists for one second alone has a time without length.
    if (!bodies.has(one.body) || (start === end ? end < second : end <= second))
      return [];
    return [
      second <= start ? one : { ...one, interval: { start: second, end } },
    ];
  }
}

/** Entries in the order of the bodies and of time. Two that follow each other under one holder become one. */
function joinEntries(
  before: readonly IAutoMovieResolvedPieces[],
  after: readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  const [front, behind]: readonly [readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]] = [
    inOrder(before),
    inOrder(after),
  ];
  if (behind.length === 0) return front;
  const joined: IAutoMovieResolvedPieces[] = [];
  let next: number = 0;
  for (const one of behind) {
    // Of what is equal the front stays before what follows it.
    while (next < front.length && compareEntries(front[next]!, one) <= 0)
      joined.push(front[next++]!);
    const last: IAutoMovieResolvedPieces | undefined = joined.at(-1);
    const follows: boolean =
      last !== undefined &&
        last.body === one.body &&
        last.holder === one.holder &&
        last.interval.end === one.interval.start;
    if (follows)
      joined[joined.length -
      1] = AutoMovieKinematicsMovementJoining.follow(last!, one);
    else joined.push(one);
  }
  for (; next < front.length; ++next) joined.push(front[next]!);
  return joined;
}

/** The same list where it is in order already, as everything is that was joined before. */
function inOrder(
  entries: readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  return entries.every(
    (one, index) => index === 0 || compareEntries(entries[index - 1]!, one) <= 0,
  )
    ? entries
    : [...entries].sort(compareEntries);
}

function compareEntries(
  a: IAutoMovieResolvedPieces,
  b: IAutoMovieResolvedPieces,
): number {
  return a.body - b.body || a.interval.start - b.interval.start;
}

/** Times of a root that follow each other are one, because nothing takes it over between them. */
function joinLed(
  led: readonly AutoMovieKinematicsStepPlaying.ILed[],
): readonly AutoMovieKinematicsStepPlaying.ILed[] {
  const joined: AutoMovieKinematicsStepPlaying.ILed[] = [];
  for (
    const one of
    [...led].sort(
      (a, b) => a.body - b.body || a.interval.start - b.interval.start,
    )
  ) {
    const last: AutoMovieKinematicsStepPlaying.ILed | undefined = joined.at(-1);
    if (
      last !== undefined &&
      last.body === one.body &&
      last.interval.end === one.interval.start
    )
      joined[joined.length -
        1] =
        { ...last, interval: { start: last.interval.start, end: one.interval.end } };
    else joined.push(one);
  }
  return joined;
}

function distinct<Entry>(entries: readonly Entry[]): readonly Entry[] {
  return entries.length < 2
    ? entries
    : [...new Map(entries.map((one) => [JSON.stringify(one), one])).values()];
}
