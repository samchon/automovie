import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { isEdge } from "../frame-moving/isEdge";
import { readPose } from "../frame-moving/readPose";
import type { ILocked } from "../joint-keeping/ILocked";
import { holdLocks } from "../joint-keeping/holdLocks";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { placeMasses } from "../mass-leading/placeMasses";
import { isSamePose } from "../piece-joining/isSamePose";
import { fitsMasses } from "../schedule-setting/fitsMasses";
import { statementInterval } from "../schedule-setting/statementInterval";
import { nameSecond } from "../staging-opening/nameSecond";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { rateSides } from "../target-solving/rateSides";
import { solidsAt } from "../target-solving/solidsAt";
import { solveSecond } from "../target-solving/solveSecond";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import { joinSpan } from "./joinSpan";

/**
 * Solve the seconds of one span and join them to its correction.
 *
 * The targets come first, each near the movement that is there without this span, so no
 * target depends on another one. A second between them begins at the movement with the
 * correction that the targets give. From the bare movement it would fall back there and
 * squeeze the correction to nothing. It reads the targets and no other second between them, so
 * a further one changes none that is solved. While the movement below is the same, only those
 * that are new are solved.
 *
 * A pose that a wish has already got is no second question. Where the movement goes through it and
 * the masses that were moved behind it are borne in it and at their places, it is taken as it is.
 * Otherwise it is asked again. That solve begins at the pose, but its departure counts from where
 * that of the first solve did. From the pose itself each solve would add a departure of its own.
 *
 * What is met or let go at a second may change the rates there at once. Then the second has a rate for
 * each side.
 *
 * A second inside of a lock comes behind those up to its begin, because the span itself may lead the
 * coordinate to the value at which it stands. So there is one more laying for each begin of a lock at most.
 *
 * @param below The movement with every other correction and without this one.
 * @param targets The poses that were solved to lead the movement.
 */
export function solveSpan(
  timed: ITimed,
  below: IMovement,
  work: ISpanWork,
  targets: readonly IPosedTarget[],
): IAutoMovieStagingResult<ISpanWork> {
  const { passes, staging, schedule } = timed;
  const { span } = work;
  const relevantUnder: readonly IAutoMovieResolvedPieces[] = relevantCorrections(
    timed,
    span,
    work.between,
    below.corrections,
    below.gaps ?? [],
  );
  const isSame: boolean =
    work.under !== null &&
    work.under.length === relevantUnder.length &&
    work.under.every((one, index) => one === relevantUnder[index]);
  const knownBySecond: ReadonlyMap<number, ISolvedKnot> = isSame
    ? new Map(work.knots.map((knot) => [knot.second, knot]))
    : new Map();
  const solve = (
    seconds: readonly number[],
    movement: IMovement,
    firsts: readonly ISolvedKnot[] | null,
    before: readonly ISolvedKnot[] = [],
  ): IAutoMovieStagingResult<readonly ISolvedKnot[]> => {
    const { pieces } = movement;
    const movementLocks: readonly ILocked[] = movement.locks ?? holdLocks(timed, pieces);
    const solids: ReturnType<typeof solidsAt> = solidsAt(
      timed,
      pieces,
      below.gaps ?? [],
    );
    const knots: ISolvedKnot[] = [];
    const add = (
      unit: string,
      knot: ISolvedKnot,
    ): IAutoMovieStagingResult<ISolvedKnot> => {
      const rated: IAutoMovieStagingResult<ISolvedKnot> = rateSides(
        timed,
        {
          unit,
          pieces,
          open: span.unknowns,
          solved: firsts ?? [...before, ...knots],
        },
        knot,
      );
      if (rated.success) knots.push(rated.value);
      return rated;
    };
    for (const second of seconds) {
      const stands: ISolvedKnot | undefined = knownBySecond.get(second);
      if (stands !== undefined) {
        knots.push(stands);
        continue;
      }
      const unit: string = `${staging.staging.id}/${nameSecond(timed, second)}`;
      const masses: ReturnType<typeof placeMasses> = placeMasses(
        timed,
        movement,
        second,
      );
      if (!masses.success) return masses;
      const target: IPosedTarget | undefined = targets.find(
        (one) => one.second === second,
      );
      let near: IAutoMovieResolvedPose | null = null;
      if (target !== undefined) {
        const side: AutoMovieCompilerSide = second === schedule.seconds[1]
          ? "left"
          : "right";
        const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose(
          {
            passes,
            staging,
            pieces,
            bodies: target.knot.pose.bodies.map(({ body }) => body),
            second,
            side,
          },
        );
        if (!there.success) return there;
        const isHeard: boolean =
          masses.value.every(({ edges }) => edges.length === 0) ||
          target.knot.parts.some(({ answers }) => answers.some(isEdge));
        const fits: IAutoMovieStagingResult<boolean> = isHeard
          ? fitsMasses(timed, there.value, masses.value)
          : { success: true, value: false };
        if (!fits.success) return fits;
        const isAnswered: boolean = span.statements.every(
          (statement) =>
            !holdsAt(statement, second) ||
            (target.knot.asked.some((part) => part.statements.includes(statement)) &&
              target.knot.parts.every(({ answers }) =>
                answers.every(
                  (answer) =>
                    answer.statement !== statement ||
                    answer.outcome.type === "met" ||
                    answer.outcome.type === "impossible",
                ),
              )),
        );
        if (
          isAnswered &&
          fits.value &&
          isSamePose(staging, target.knot.pose, there.value)
        ) {
          const taken: IAutoMovieStagingResult<ISolvedKnot> = add(unit, {
            ...target.knot,
            pose: there.value,
          });
          if (!taken.success) return taken;
          continue;
        }
        near = nearAgain(target, there.value);
      }
      const knot: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
        unit,
        second,
        pieces,
        open: span.unknowns,
        stated: (body, freedom) => target === undefined || !isLaid(target, body, freedom) || target.stated(body, freedom),
        solved: firsts ?? [...before, ...knots],
        masses: masses.value,
        solids,
        locks: movementLocks,
        ...(target === undefined || near === null ? {} : { guess: target.knot.pose, near }),
      });
      if (!knot.success) return knot;
      const added: IAutoMovieStagingResult<ISolvedKnot> = add(unit, knot.value);
      if (!added.success) return added;
    }
    return { success: true, value: knots };
  };
  const join = (all: readonly ISolvedKnot[]): ReturnType<typeof joinSpan> => joinSpan(
    timed,
    span,
    below.pieces,
    all,
  );

  const grow = (
    all: ReturnType<typeof joinSpan>,
  ): IAutoMovieStagingResult<IMovement> =>
    playMovement(timed, {
      ...below,
      corrections: [...below.corrections, ...all.corrections],
    });
  const first: IAutoMovieStagingResult<readonly ISolvedKnot[]> = solveFirst();
  if (!first.success) return first;
  let knots: readonly ISolvedKnot[] = first.value;
  let joined: ReturnType<typeof joinSpan> = join(knots);
  if (work.between.length > 0) {
    const grown: IAutoMovieStagingResult<IMovement> = grow(joined);
    if (!grown.success) return grown;
    const others: IAutoMovieStagingResult<readonly ISolvedKnot[]> = solve(
      work.between,
      grown.value,
      first.value,
    );
    if (!others.success) return others;
    knots =
      [...first.value, ...others.value].sort((a, b) => a.second - b.second);
    joined = join(knots);
  }
  return {
    success: true,
    value: { ...work, ...joined, knots, under: relevantUnder },
  };

  /** Solve the seconds that are asked first, those outside of every lock before the others. */
  function solveFirst(): IAutoMovieStagingResult<readonly ISolvedKnot[]> {
    const locked: readonly ILocked[] = (below.locks ?? holdLocks(timed, below.pieces)).filter(
      (one) =>
        span.unknowns.some(
          ({ body, coordinates }) => body === one.body && coordinates.includes(one.coordinate),
        ),
    );
    /** The last begin of the locks in which a second lies. */
    const begunAt = (second: number): number =>
      Math.max(
        -Infinity,
        ...locked.filter(({ interval: { start, end } }) => start < second && second <= end).map((
          { interval },
        ) => interval.start),
      );
    const seconds: readonly number[] = [...span.seconds];
    const done: ISolvedKnot[] = [];
    for (
      const begun of
      [...new Set(seconds.map(begunAt))].sort((a, b) => a - b)
    ) {
      const there: IAutoMovieStagingResult<IMovement> =
        done.length === 0 ? { success: true, value: below } : grow(join(done));
      if (!there.success) return there;
      const own: IAutoMovieStagingResult<readonly ISolvedKnot[]> = solve(
        seconds.filter((second) => begunAt(second) === begun),
        there.value,
        null,
        done,
      );
      if (!own.success) return own;
      done.push(...own.value);
    }
    return { success: true, value: done.sort((a, b) => a.second - b.second) };
  }

  function holdsAt(statement: number, second: number): boolean {
    const { start, end } = statementInterval(
      staging,
      schedule.seconds,
      statement,
    );
    return start <= second && second <= end;
  }
}

/** The movement with what the target gave a value put back to where that solve counted from. */
function nearAgain(
  { laid, near }: IPosedTarget,
  there: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose {
  return {
    bodies: there.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const first: IAutoMovieResolvedPose.IBody | undefined = near.bodies.find((
        { body },
      ) => body === one.body);
      if (first === undefined) return one;
      const values: Float64Array = one.values.slice();
      for (const { body, coordinates } of laid)
        if (body === one.body)
          for (const coordinate of coordinates)
          values[coordinate] = first.values[coordinate]!;
      return { ...one, values };
    }),
  };
}

function isLaid(
  { laid }: IPosedTarget,
  body: number,
  freedom: "root" | number,
): boolean {
  return laid.some(
    (one) => one.body === body && freedom !== "root" && one.coordinates.includes(freedom),
  );
}

/**
 * Filter `corrections` to those that can affect `solveSpan` for `span` and `between`.
 *
 * Includes every body in `span.unknowns`, every body referenced by any statement reading
 * those unknowns or listed in `span.statements`, every meeting partner and transitive holder
 * of those bodies, and (unless a relevant statement reads a future moment) restricts to
 * corrections that begin at or before the span's end.
 */
function relevantCorrections(
  timed: ITimed,
  span: IAutoMovieResolvedSpan,
  between: readonly number[],
  corrections: readonly IAutoMovieResolvedPieces[],
  gaps: readonly NonNullable<IMovement["gaps"]>[number][],
): readonly IAutoMovieResolvedPieces[] {
  const { staging, reads, holders, schedule } = timed;
  const bodies: Set<number> = new Set();
  const seenStatements: Set<number> = new Set();
  const addStatement = (number: number): void => {
    if (seenStatements.has(number)) return;
    seenStatements.add(number);
    const read = reads.statements[number];
    if (read === undefined) return;
    for (const one of read.unknowns) bodies.add(one.body);
    for (const one of read.may) bodies.add(one.body);
    for (const body of read.changes) bodies.add(body);
    for (const body of read.loose) bodies.add(body);
    for (const body of read.masses) bodies.add(body);
    for (const body of read.carried) bodies.add(body);
    for (const end of read.ends) bodies.add(end.body);
  };
  for (const { body, root, coordinates } of span.unknowns) {
    bodies.add(body);
    const bodyReads = reads.bodies[body];
    if (bodyReads !== undefined) {
      if (root)
        for (const number of bodyReads.root) addStatement(number);
      for (const coordinate of coordinates) {
        const list = bodyReads.coordinates[coordinate];
        if (list !== undefined)
          for (const number of list) addStatement(number);
      }
    }
  }
  for (const number of span.statements) addStatement(number);

  const hasSolids = (body: number): boolean =>
    staging.bodies[body]?.rig.rig.links.some((link) => link.solids.length > 0) ??
    false;

  // Expand transitively through global clearance margins, kept gaps, holders, and meeting laws
  // so carried bodies, global-margin obstacles, and kept-gap partners stay coupled.
  const hasGlobalMargin: boolean = staging.staging.clearance !== null;
  let grew: boolean = true;
  while (grew) {
    grew = false;
    const before: number = bodies.size;
    if (hasGlobalMargin && [...bodies].some(hasSolids)) {
      for (let b: number = 0; b < staging.bodies.length; ++b)
        if (hasSolids(b)) bodies.add(b);
    }
    for (const gap of gaps) {
      if (bodies.has(gap.a.body) || bodies.has(gap.b.body)) {
        if (gap.a.body >= 0) bodies.add(gap.a.body);
        if (gap.b.body >= 0) bodies.add(gap.b.body);
      }
    }
    for (const held of holders) {
      if (!bodies.has(held.body)) continue;
      for (const relation of held.relations) addStatement(relation);
    }
    for (const [number, { statement }] of staging.statements.entries()) {
      if (statement.type !== "meeting" || seenStatements.has(number)) continue;
      const read = reads.statements[number];
      if (
        read !== undefined &&
        (read.unknowns.some((one) => bodies.has(one.body)) ||
          read.ends.some((end) => bodies.has(end.body)))
      )
        addStatement(number);
    }
    grew = bodies.size > before;
  }

  let cutEnd: number = Math.max(
    span.interval.end,
    span.violated.end,
    ...span.seconds,
    ...between,
  );
  for (const number of seenStatements) {
    const read = reads.statements[number];
    if (read === undefined) continue;
    for (const kept of read.values) {
      const second: number = schedule.seconds[kept.moment] ?? Infinity;
      if (second > cutEnd) cutEnd = second;
    }
  }
  return corrections.filter(
    (one) => bodies.has(one.body) && one.interval.start <= cutEnd,
  );
}
