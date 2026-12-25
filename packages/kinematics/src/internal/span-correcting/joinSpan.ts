import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import { findingsOf } from "../finding-placing/findingsOf";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISwing } from "./ISwing";
import { findSwings } from "./findSwings";

/**
 * Join the solved seconds of a span to the difference from the movement below it.
 *
 * It grows out of nothing at the begin of the span and is nothing again at its end, also where a
 * body begins or ceases to exist. Only where something is missed at that very second, there is no
 * time to grow in, and the difference is whole there.
 *
 * A root is joined for each holder by itself, because its axes change with the holder. Where
 * nothing is solved at the second of that change, the difference is nothing there.
 *
 * A second whose rate changes at once is left with another rate than it is reached.
 *
 * There is always a difference. What the poses do not give for it is told, and an answer of a span
 * that is joined again takes its findings with it.
 *
 * @param below The movement of all bodies without this span.
 */
export function joinSpan(
  { passes, staging, schedule }: ITimed,
  { interval, violated, unknowns }: Pick<IAutoMovieResolvedSpan, "interval" | "violated" | "unknowns">,
  below: readonly IAutoMovieResolvedPieces[],
  solved: readonly ISolvedKnot[],
): IJoined {
  const corrections: IAutoMovieResolvedPieces[] = [];
  const swings: ISwing[] = [];
  const findings: IPasses.IFinding[] = [];
  const knots: readonly ISolvedKnot[] = [...solved].sort(
    (a, b) => a.second - b.second,
  );
  for (const { body, root, coordinates } of unknowns) {
    const life: IAutoMovieMotionInterval = {
      start: schedule.seconds[staging.bodies[body]!.from]!,
      end: schedule.seconds[staging.bodies[body]!.to]!,
    };
    const within: IAutoMovieMotionInterval = {
      start: Math.max(interval.start, life.start),
      end: Math.min(interval.end, life.end),
    };
    const parts: readonly (readonly [IAutoMovieResolvedPart.IUnknown, IAutoMovieMotionInterval, number])[] = [
      ...(coordinates.length === 0 ? [] : ([[{ body, root: false, coordinates }, within, -1]] as const)),
      ...(root ? holdersOf(below, body, within) : []),
    ];
    for (const [unknown, time, holder] of parts) {
      // A border between two holders keeps its whole difference when it is a solved second.
      const grows: boolean = time.start === within.start &&
        (time.start !== life.start ||
        violated.start > time.start);
      const fades: boolean = time.end === within.end &&
        (time.end !== life.end ||
        violated.end < time.end);
      const own: readonly ISolvedKnot[] = knots.filter(
        ({ second }) => (grows ? second > time.start : second >= time.start) && (fades ? second < time.end : second <= time.end),
      );
      if (own.length === 0) continue;
      const holders: Int32Array = new Int32Array(staging.bodies.length).fill(
        -1,
      );
      holders[body] = holder;
      const ends: AutoMovieKinematicsPoseJoining.IProps["ends"] = [
        endOf(own[0]!.second, time.start),
        endOf(own.at(-1)!.second, time.end),
      ];
      const one: ReturnType<typeof passes.joinPoses> = passes.joinPoses({
        staging,
        // At a border the entry of the other holder states the root in other axes.
        base: unknown.root ? below.filter((entry) => entry.body !== body || covers(entry.interval, time)) : below,
        unknowns: [unknown],
        holders,
        knots: own.map(({ second, pose, before }) => ({ second, before: before ?? null, after: pose })),
        ends,
      });
      findings.push(...findingsOf(one));
      corrections.push(...one.value);
      swings.push(
        ...one.value.flatMap((pieces) => findSwings(pieces, ends[0].type === "nothing", ends[1].type === "nothing")),
      );
    }
  }
  return { corrections, swings, findings };
}

/** The difference that a span lays on the movement. */
interface IJoined {
  readonly corrections: readonly IAutoMovieResolvedPieces[];

  /** Where it leaves the way between nothing and its first or last pose. */
  readonly swings: readonly ISwing[];

  /** What was joined otherwise than it was solved. */
  readonly findings: readonly IPasses.IFinding[];
}

/** A knot at the end of the time keeps its difference. Behind any other one it runs out. */
function endOf(knot: number, end: number): AutoMovieKinematicsPoseJoining.IEnd {
  return knot === end ? { type: "kept" } : { type: "nothing", second: end };
}

function covers(
  outer: IAutoMovieMotionInterval,
  inner: IAutoMovieMotionInterval,
): boolean {
  return outer.start <= inner.start && inner.end <= outer.end;
}

function holdersOf(
  below: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): readonly (readonly [IAutoMovieResolvedPart.IUnknown, IAutoMovieMotionInterval, number])[] {
  return below
    .filter((one) => one.body === body && one.interval.start < end && start < one.interval.end)
    .map((one) => [
      { body, root: true, coordinates: new Int32Array(0) },
      { start: Math.max(start, one.interval.start), end: Math.min(end, one.interval.end) },
      one.holder,
    ]);
}
