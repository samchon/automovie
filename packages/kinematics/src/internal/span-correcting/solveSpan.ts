import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { holdOf } from "../contact-resting/holdOf";
import { isRolled } from "../contact-resting/isRolled";
import { isOneSecond } from "../curve-writing/isOneSecond";
import { isEdge } from "../frame-moving/isEdge";
import { readPose } from "../frame-moving/readPose";
import type { ILocked } from "../joint-keeping/ILocked";
import { followTies } from "../joint-keeping/followTies";
import { holdLocks } from "../joint-keeping/holdLocks";
import { isRated } from "../joint-keeping/isRated";
import { restNear } from "../joint-keeping/restNear";
import { coordinateName } from "../least-work/coordinateName";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import * as activeTime from "../least-work/statementInterval";
import { straysAcross } from "../least-work/straysAcross";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { compareScores } from "../leg-solving/compareScores";
import { playMovement } from "../leg-solving/playMovement";
import { placeMasses } from "../mass-leading/placeMasses";
import { sameValue } from "../motion-measuring/sameValue";
import { isSamePose } from "../piece-joining/isSamePose";
import { findPieces } from "../pose-joining/findPieces";
import { fitsMasses } from "../schedule-setting/fitsMasses";
import { statementInterval } from "../schedule-setting/statementInterval";
import { prepareSolvePlan } from "../solve-order/prepareSolvePlan";
import { nameSecond } from "../staging-opening/nameSecond";
import { strikesAt } from "../strike-resolving/strikesAt";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { rateSides } from "../target-solving/rateSides";
import { solidsAt } from "../target-solving/solidsAt";
import { solveSecond } from "../target-solving/solveSecond";
import type { IHeldSource } from "./IHeldSource";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanReach } from "./ISpanReach";
import type { ISpanWork } from "./ISpanWork";
import { bendStretched } from "./bendStretched";
import { canKeepJoin } from "./canKeepJoin";
import { carryHeldPose } from "./carryHeldPose";
import { correctionRoots } from "./correctionRoots";
import { easeInteriorNear } from "./easeInteriorNear";
import { findHeldSources } from "./findHeldSources";
import { groupLockedSeconds } from "./groupLockedSeconds";
import { guideContact } from "./guideContact";
import { joinSpan } from "./joinSpan";
import { listSparedSeconds } from "./listSparedSeconds";
import { matchesContactRate } from "./matchesContactRate";
import { prepareJointReach } from "./prepareJointReach";
import { readSpanReach } from "./readSpanReach";
import { relevantCorrections } from "./relevantCorrections";
import { scoreKnots } from "./scoreKnots";
import { sideToRate } from "./sideToRate";
import { solvedPrefix } from "./solvedPrefix";
import { withContactRates } from "./withContactRates";

type Fold = NonNullable<ISpanWork["failedFolds"]>[number];

/**
 * Solve the seconds of one span and join them to its correction.
 *
 * The targets come first, each near the movement that is there without this span, so no
 * target depends on another one. A second that a hold ties to one of them goes on with the
 * difference that was solved there, because the hold does not state where two bodies that both may
 * move stay together. A second between them begins at the movement with the
 * correction that the targets give. From the bare movement it would fall back there and
 * squeeze the correction to nothing. Under uninterrupted holds a repaired joint limit or a
 * fixed contact point needs the last correction to guide further splits. The targets alone
 * could take the joint past its limit or lead a limb back to another fold of the same contact.
 * While the movement below is the same only new seconds are
 * solved. At a joint with limited speed or acceleration each new interior pose also has to be within
 * reach of its neighbours. A pair that no such joint can join reopens both ends together once. What only an
 * acceleration forbids, alone or together with a speed cap, is retried without losing a met contact.
 * Where a pose misses its place to stay within reach
 * of a neighbour, the neighbour gives way if less is missed then.
 *
 * A pose that a wish has already got is no second question. Where the movement goes through it and
 * the masses that were moved behind it are borne in it and at their places, its solved joint
 * values are used again if what it reads at other moments and its roots also stayed the same. Under a
 * root that was laid elsewhere since, they hold the contact beside the place that its rates and the next
 * solves belong to.
 * Otherwise it is asked again. That solve begins at the pose with every freedom, also with those that are
 * stated, or it would go all the way from the posture before once more and could end on it. But its departure
 * counts from where that of the first solve did. From the pose itself each solve would add a departure of its
 * own. A pose on which the first solve did not settle lies anywhere on its way and is only a guess.
 *
 * The rates of a pose that is used again belong to the way of its roots, so they alone are asked again where a
 * body goes otherwise than in the solve of that pose. What is met or let go at a second may change the rates
 * there at once. Then the second has a rate for each side. A stretched chain gets its rate from the second
 * beside it once all are solved.
 *
 * A second inside of a lock comes behind those up to its begin, because the span itself may lead the
 * coordinate to the value at which it stands. So there is one more laying for each begin of a lock at most.
 *
 * @param below The movement with every other correction and without this one.
 * @param targets The poses that were solved to lead the movement.
 * @param reachOf What the span can read, where a caller has it already.
 * @param prior A previous join of these same endpoints on the same movement.
 */
export function solveSpan(
  timed: ITimed,
  below: IMovement,
  work: ISpanWork,
  targets: readonly IPosedTarget[],
  reachOf: () => ISpanReach = () => readSpanReach(timed, work.span, below),
  prior?: ISpanWork,
): IAutoMovieStagingResult<ISpanWork> {
  const { passes, staging, schedule } = timed;
  const roots = correctionRoots(timed, work.span.unknowns);
  const originalPieces = findPieces.reader(below.pieces);
  let originalLocks = below.locks;
  const locksBelow = (): readonly ILocked[] => {
    originalLocks ??= holdLocks(timed, below.pieces);
    return originalLocks;
  };
  // A decision named by cutSpans can also be a former worst second
  // after a union. Keep its chosen representative through both refits.
  const decision = timed.cut === null ? undefined : schedule.seconds[timed.cut];
  const handover = decision === undefined ? undefined
    : work.span.seconds.find((second) => isOneSecond(second, decision));
  // Former worst seconds that nothing names get a pose only where the way through the others misses them.
  const spared: ReadonlySet<number> = work.spared?.length
    ? listSparedSeconds(work.span, work.spared, [
      ...(handover === undefined ? [] : [handover]),
      ...targets.map(({ second }) => second),
      ...work.knots.filter(hasRates).map(({ second }) => second),
      ...Array.from(work.span.statements).flatMap((index) => {
        const active = activeTime.statementInterval(staging.statements[index]!, schedule);
        return [
          ...(active ? [active.start, active.end] : []),
          ...timed.reads.statements[index]!.values.map(({ moment }) => schedule.seconds[moment]!),
        ];
      }),
      ...locksBelow().flatMap(({ interval }) => [interval.start, interval.end]),
      ...below.masses.flatMap(({ interval }) => [interval.start, interval.end]),
    ])
    : new Set<number>();
  const span: IAutoMovieResolvedSpan = spared.size
    ? { ...work.span, seconds: work.span.seconds.filter((second) => !spared.has(second)) }
    : work.span;
  let originalGroups: ReturnType<typeof groupLockedSeconds> | undefined;
  const groupsBelow = (): ReturnType<typeof groupLockedSeconds> => {
    originalGroups ??= groupLockedSeconds(span, locksBelow());
    return originalGroups;
  };
  const plan = prepareSolvePlan((asked) => passes.orderSolve(asked), passes.weighRig);
  let impacts: ReturnType<typeof strikesAt> | undefined;
  let selected: {
    readonly masses: IMovement["masses"];
    readonly gaps: IMovement["gaps"];
    readonly bodies: Int32Array | undefined;
  } | undefined;
  let reached: ISpanReach | undefined;
  const spanReach = (): ISpanReach => {
    reached ??= reachOf();
    return reached;
  };
  const relevantUnder: readonly IAutoMovieResolvedPieces[] = relevantCorrections(
    below.corrections,
    work.between,
    spanReach,
  );
  const isSame: boolean =
    work.under !== null &&
    work.under.length === relevantUnder.length &&
    work.under.every((one, index) => one === relevantUnder[index]);
  const knownBySecond = new Map<number, ISolvedKnot>();
  // A target can give a position without the rates needed to join a
  // span. Let the ordinary solve supply both sides of such a knot.
  if (isSame && !work.copied)
    for (const knot of work.knots)
      if (hasRates(knot)) knownBySecond.set(knot.second, knot);
  const travel = prepareJointReach(timed, span);
  const reopen = new Map<number, readonly [ISolvedKnot | undefined, ISolvedKnot | undefined]>();
  const revised = new Map<number, ISolvedKnot>();
  const targetAt = new Map<number, IPosedTarget>();
  for (const target of targets)
    if (!targetAt.has(target.second)) targetAt.set(target.second, target);
  let generated: Set<number> | undefined;
  let boundaries: {
    knots: readonly ISolvedKnot[];
    points: number[];
    anchors: ReadonlySet<number>;
    fixed: ReadonlySet<number>;
  } | undefined;
  // A redundant chain can reach one fixed site with different folds.
  // When both adjoining cubics slip, fit the new splits and the
  // intervening excursion from the surrounding solutions together.
  const folds = new Set<number>();
  if (work.foldRuns?.length && knownBySecond.size) {
    const positions = new Map(work.knots.map(({ second }, i) => [second, i]));
    for (const { start, end, statement } of work.foldRuns) {
      const a = positions.get(start);
      const b = positions.get(end);
      if (a === undefined || b === undefined || !knownBySecond.has(start) || !knownBySecond.has(end)) continue;
      const held = staging.statements[statement]!;
      if (held.statement.type !== "relation" || held.statement.meet !== "frames" ||
        schedule.seconds[held.from]! > start || schedule.seconds[held.to]! < end) continue;
      const run = work.knots.slice(a + 1, b);
      if (run.some(({ second }) => !knownBySecond.has(second)) ||
        protectedInside(work.knots, start, end)) continue;
      const separate = timed.reads.statements[statement]!.unknowns.some(({ body, coordinates }) => {
        const values = (knot: ISolvedKnot) => knot.pose.bodies.find((one) => one.body === body)?.values;
        const left = values(work.knots[a]!);
        const right = values(work.knots[b]!);
        if (!left || !right) return false;
        const middle = run.map(values);
        return coordinates.some((axis) => {
          const from = left[axis]!;
          const to = right[axis]!;
          const width = Math.max(Math.abs(to - from),
            coordinateTolerance(staging.bodies[body]!.rig, axis, staging.staging.tolerance));
          return middle.every((v) => v && (v[axis]! < Math.min(from, to) - width ||
            v[axis]! > Math.max(from, to) + width));
        });
      });
      if (!separate) continue;
      for (const { second } of run) {
        folds.add(second);
        knownBySecond.delete(second);
      }
    }
  }
  if (work.missedBoth?.size && knownBySecond.size)
    for (let i = 1; i + 1 < work.knots.length; ++i) {
      const knot = work.knots[i]!;
      const { second } = knot;
      const missed = work.missedBoth.get(second);
      if (!missed || !knownBySecond.has(second)) continue;
      const a = work.knots[i - 1]!;
      const b = work.knots[i + 1]!;
      if (!freeSplit(work.knots, knot, a.second, b.second)) continue;
      if (!missed.some((index) => changesFold(index, a, knot, b))) continue;
      folds.add(second);
      knownBySecond.delete(second);
    }
  // Only reopen a generated interior pose when the played joint actually
  // missed acceleration in its gap. The existing subdivision then solves
  // both neighbours with the new knot, keeping targets and impacts fixed.
  const cleared = new Map<number, IAutoMovieResolvedSpan["unknowns"]>();
  if (travel && work.rateGaps?.length && knownBySecond.size) {
    const contact = span.statements.some((number) => staging.statements[number]!.statement.type === "relation");
    for (const { start, end } of work.rateGaps)
      for (const second of [start, end]) {
        const knot = knownBySecond.get(second);
        if (!knot || knot.before || knot.kept?.length || knot.openings?.length ||
          targetAt.has(second) || !isBetween(second) ||
          protectedAt(work.knots, second)) continue;
        if (!contact) {
          // A gap beside a meeting can use a different tangent only on
          // the joint that exceeded acceleration and moves that clearance.
          const open = roots.open(span.unknowns, second).flatMap(({ body, coordinates }) => {
            const { id, rig } = staging.bodies[body]!;
            const free = coordinates.filter((axis) => {
              if (isRated(timed, body, axis, second) || isRolled(timed, body, axis, second) ||
                below.locks?.some((lock) => lock.body === body && lock.coordinate === axis &&
                  lock.interval.start <= second && second <= lock.interval.end)) return false;
              const name = coordinateName(rig, axis);
              if (!work.rateLimits?.some((limit) => limit.start === start && limit.body === id && limit.part === name) ||
                rig.coordinates.some((_, i) => i !== axis && coordinateName(rig, i) === name)) return false;
              return span.statements.some((index) => {
                const resolved = staging.statements[index]!;
                const { statement } = resolved;
                if (statement.type !== "meeting" && !(statement.type === "goal" &&
                  statement.aim.type === "measure" && statement.aim.measure.type === "clearance")) return false;
                const held = activeTime.statementInterval(resolved, schedule);
                return held !== null && held.start <= second && second <= held.end &&
                  held.start < end && start < held.end && timed.reads.statements[index]!.may.some((one) =>
                    one.body === body && one.coordinates.includes(axis));
              });
            });
            return free.length ? [{ body, root: false, coordinates: free }] : [];
          });
          if (!open.length) continue;
          cleared.set(second, open);
        }
        knownBySecond.delete(second);
      }
  }
  const sources: ReadonlyMap<number, IHeldSource> = findHeldSources(
    timed,
    span,
    new Set(targetAt.keys()),
  );
  // A previous step owns the pose at the cut. A support beginning
  // exactly there still owns the outgoing velocity of its joints.
  const cut = span.interval.start;
  const landing = cut > schedule.seconds[0]! && cut < span.seconds[0]! &&
    span.statements.some((index) => {
      const one = staging.statements[index]!;
      return one.statement.type === "relation" && one.statement.meet === "frames" &&
        schedule.seconds[one.from] === cut && schedule.seconds[one.to]! > cut &&
        timed.reads.statements[index]!.unknowns.some(({ body, coordinates }) =>
          span.unknowns.some((own) => own.body === body &&
            coordinates.some((axis) => own.coordinates.includes(axis))));
    });
  // A retry cannot recover a lost contact at a second already solved.
  // Even discarding the knot would leave that contact without its answer.
  let preserving: ReadonlyMap<number, ISolvedKnot> | undefined;
  let lostContact = false;
  const solve = (
    seconds: readonly number[],
    movement: IMovement,
    firsts: readonly ISolvedKnot[] | null,
    done: ISolvedKnot[] = [],
    prefix = solvedPrefix(firsts ?? done),
  ): IAutoMovieStagingResult<readonly ISolvedKnot[]> => {
    const { pieces } = movement;
    const framePieces = pieces === below.pieces ? originalPieces : findPieces.reader(pieces);
    // A correction may read a stationary bearer or a fixed participant in
    // addition to its unknowns. Use the play's complete connected groups.
    // A discovered contact or an impact can join groups outside the declaration.
    let participants: Int32Array | undefined;
    if (timed.targetBodies && staging.bodies.length > 1 && !timed.touches?.length &&
      !timed.struck?.size && !movement.runs.length &&
      seconds.some((second) => !knownBySecond.has(second))) {
      impacts ??= strikesAt(timed);
      const strikes = impacts;
      if (!seconds.some((second) => strikes.has(second))) {
        const { masses, gaps } = movement;
        if (!selected || selected.masses !== masses || selected.gaps !== gaps) {
          const used = new Set(spanReach().bodies);
          for (const mass of masses)
            for (const body of mass.bodies) used.add(body);
          for (const { a, b } of gaps ?? []) {
            if (a.body >= 0) used.add(a.body);
            if (b.body >= 0) used.add(b.body);
          }
          selected = { masses, gaps, bodies: timed.targetBodies(timed, used, span.statements) };
        }
        participants = selected.bodies;
      }
    }
    const reading = { framePieces, participants };
    const movementLocks: readonly ILocked[] = movement.locks ??
      (pieces === below.pieces ? locksBelow() : holdLocks(timed, pieces));
    const ties: ReturnType<typeof followTies> = followTies(
      timed,
      pieces,
      seconds.reduce((last, second) => Math.max(last, second), -Infinity),
    );
    const solids: ReturnType<typeof solidsAt> = solidsAt(
      timed,
      pieces,
      below.gaps ?? [],
    );
    const knots: ISolvedKnot[] = [];
    const record = (knot: ISolvedKnot): void => {
      const prior = preserving?.get(knot.second);
      if (prior && prior !== knot && !keepsContact(prior, knot)) lostContact = true;
      knots.push(knot);
      if (firsts === null) done.push(knot);
    };
    // Interior seconds come in order. Index the fixed neighbours once and take the last
    // newly solved knot when it lies nearer on the left.
    const guide = firsts !== null &&
      span.statements.some((index) => staging.statements[index]!.statement.type === "relation")
      ? guideContact(timed, span, seconds.length > 1 && relevantUnder.length > 0) : null;
    const fixed = firsts === null || (travel === null && !guide) ? [] : [
      ...firsts, ...seconds.flatMap((second) => knownBySecond.get(second) ?? []),
    ].sort((a, b) => a.second - b.second);
    let next = 0;
    const add = (
      unit: string,
      knot: ISolvedKnot,
      replay?: Parameters<typeof rateSides>[1]["replay"],
    ): IAutoMovieStagingResult<ISolvedKnot> => {
      const rated: IAutoMovieStagingResult<ISolvedKnot> = rateSides(
        timed,
        {
          unit,
          pieces,
          plan,
          ...reading,
          open: cleared.get(knot.second) ?? roots.open(span.unknowns, knot.second),
          ...(replay === undefined ? {} : { replay }),
          ...prefix,
          locks: movementLocks,
          ties,
          // The rates of a side hear no earlier gap.
          ...(below.gaps?.length ? {} : { solids }),
        },
        knot,
      );
      if (rated.success) {
        record(rated.value);
        if (reopen.size) revised.set(knot.second, rated.value);
      }
      return rated;
    };
    const latest = (one: ISolvedKnot | undefined): ISolvedKnot | undefined =>
      one === undefined ? undefined : (revised.get(one.second) ?? one);
    for (const second of seconds) {
      if (lostContact) break;
      const again = reopen.get(second);
      const stands: ISolvedKnot | undefined = knownBySecond.get(second);
      if (stands !== undefined) {
        record(stands);
        continue;
      }
      const unit: string = `${staging.staging.id}/${nameSecond(timed, second)}`;
      if (landing && second === cut) {
        const entry = readPose({ passes, staging, pieces, framePieces, bodies: participants ?? staging.bodies.keys(), second, side: "right" });
        if (!entry.success) return entry;
        const rated = solveSecond(timed, {
          unit, second, pieces, plan, ...reading, near: entry.value, rated: "right",
          open: roots.open(span.unknowns, second).filter((one) => one.coordinates.length > 0)
            .map((one) => ({ ...one, root: false })),
          stated: () => true, ...prefix, solids, locks: movementLocks, ties,
        });
        if (!rated.success) return rated;
        record({ ...rated.value, before: entry.value });
        continue;
      }
      const masses: ReturnType<typeof placeMasses> = placeMasses(
        timed,
        movement,
        second,
      );
      if (!masses.success) return masses;
      const target: IPosedTarget | undefined = targetAt.get(second);
      let near: IAutoMovieResolvedPose | null = null;
      let guess: IAutoMovieResolvedPose | undefined;
      let isAnswer = false;
      // A different opening invalidates the old solution as a starting
      // guess. It could meet the endpoint without clearing the new path.
      // So does a start that the movement gave with the old opening.
      let origin = target;
      if (target !== undefined) {
        const side: AutoMovieCompilerSide = second === schedule.seconds[1]
          ? "left"
          : "right";
        const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose(
          {
            passes,
            staging,
            pieces,
            framePieces,
            bodies: target.knot.pose.bodies.map(({ body }) => body),
            second,
            side,
          },
        );
        if (!there.success) return there;
        const isSameOpening = sameSources(target.knot) && target.knot.pose.bodies.every(
          ({ body, parted }) => sameValue(parted, there.value.bodies.find((
            one,
          ) => one.body === body)?.parted),
        );
        if (!isSameOpening) origin = fromRest(staging, target);
        const apart = target.knot.supported !== undefined && sameValue(target.knot.supported, masses.value);
        const isHeard: boolean = apart || (
          (masses.value.every(({ edges }) => edges.length === 0) ||
            target.knot.parts.some(({ answers }) => answers.some(isEdge))) &&
          !joinsWriters(staging, plan.movesMass, target.knot, masses.value));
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
        if (isSameOpening && hasIncomingRates(target.knot)) {
          guess = target.knot.pose;
          // A target can omit a hold that the correction now has to meet.
          // Its guess must then leave stated freedoms on the incoming path.
          isAnswer = isAnswered && !target.reported &&
            target.knot.parts.every(({ stopped }) => stopped === "settled");
        }
        // The pose can seed another solve. Only a silent target can also
        // supply its completed answer without replaying the findings.
        const replay: IAutoMovieResolvedPose | null =
          !target.reported && again === undefined && isHeard && isAnswered &&
          guess !== undefined && isSamePose(staging, guess, there.value)
            ? takeJoints(timed, target.knot, there.value, roots.open(span.unknowns, second), movementLocks)
            : null;
        const fits: IAutoMovieStagingResult<boolean> = replay === null
          ? { success: true, value: false }
          : fitsMasses(timed, replay, masses.value, apart);
        if (!fits.success) return fits;
        if (replay !== null && fits.value) {
          let knot: ISolvedKnot = { ...target.knot, pose: replay };
          let contact: AutoMovieCompilerSide | "both" | null = sideToRate(
            timed,
            span,
            target.knot,
            replay,
          );
          const active: readonly number[] | null = contact === null
            ? null
            : Array.from(plan.active(staging, schedule.seconds, second));
          const plain: boolean = masses.value.length === 0 &&
            !below.gaps?.length;
          if (
            active?.length === 1 &&
            plain &&
            movementLocks.length === 0 &&
            staging.staging.clearance === null
          ) {
            const matched: IAutoMovieStagingResult<boolean> = matchesContactRate(
              timed,
              replay,
              active[0]!,
            );
            if (!matched.success) return matched;
            if (matched.value) contact = null;
          }
          if (contact !== null) {
            // The pose is known. Only the rates have to follow the root
            // motion that was laid after the target solve.
            const rated: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(
              timed,
              {
                unit,
                second,
                pieces,
                plan,
                open: roots.open(span.unknowns, second),
                ...reading,
                near: replay,
                stated: () => true,
                ...prefix,
                masses: masses.value,
                solids,
                locks: movementLocks,
                ties,
                rated: contact,
              },
            );
            if (!rated.success) return rated;
            knot = withContactRates(target.knot, rated.value);
          }
          // The separate side solves have neither mass places nor earlier
          // gaps, so a solve carrying those cannot stand in for one.
          const taken: IAutoMovieStagingResult<ISolvedKnot> = add(
            unit,
            knot,
            active === null
              ? undefined
              : { active, rated: plain && contact !== "both" ? contact : null },
          );
          if (!taken.success) return taken;
          continue;
        }
        near = there.value;
      }
      const openAtSecond = (at: number): typeof span.unknowns => {
        if (at >= span.violated.start && at <= span.violated.end)
          return span.unknowns;
        return span.unknowns.flatMap((u) => {
          if (!u.root) return [u];
          const placedByMass: boolean = movement.masses.some(
            ({ bodies, interval: mIv, leads }) =>
              leads !== false &&
              bodies.includes(u.body) &&
              ((at < span.violated.start &&
                mIv.end <= span.violated.start &&
                mIv.start <= at &&
                at < mIv.end) ||
                (at > span.violated.end &&
                  mIv.start >= span.violated.end &&
                  mIv.start < at &&
                  at <= mIv.end)),
          );
          if (!placedByMass) return [u];
          return u.coordinates.length > 0
            ? [{ ...u, root: false }]
            : [];
        });
      };
      const openNow = cleared.get(second) ?? roots.open(
        openAtSecond(second), second, second,
        target && { roots: target.roots, interval: span.interval },
      );
      let interiorNear: IAutoMovieResolvedPose | null = null;
      if (cleared.has(second)) {
        interiorNear = work.knots.find((one) => one.second === second)!.pose;
      } else if (firsts !== null && target === undefined) {
        const eased = easeInteriorNear(timed, pieces, openNow, second, framePieces, participants);
        if (!eased.success) return eased;
        interiorNear = eased.value;
      } else if (target === undefined) {
        const carried: IAutoMovieStagingResult<IAutoMovieResolvedPose | null> = carryHeld(
          second,
          prefix.solvedAt,
          participants,
        );
        if (!carried.success) return carried;
        interiorNear = carried.value;
      }
      while (next < fixed.length && fixed[next]!.second <= second) ++next;
      const prior = fixed[next - 1];
      const following = fixed[next];
      if (guide && prior && following && target === undefined && interiorNear === null) {
        const there = readPose({
          passes, staging, pieces, framePieces, bodies: participants ?? staging.bodies.keys(), second, side: "right",
        });
        if (!there.success) return there;
        interiorNear = guide(prior, following, there.value, second, openNow);
      }
      const recent = knots.at(-1);
      const left = recent && (!prior || recent.second > prior.second)
        ? recent
        : prior;
      const reach = again !== undefined && (again[0] !== undefined || again[1] !== undefined)
        ? travel?.between(second, latest(again[0]), latest(again[1]))
        : firsts !== null
          ? travel?.between(second, left, fixed[next])
          : undefined;
      const knot: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
        unit,
        second,
        pieces,
        plan,
        ...reading,
        open: openNow,
        ...(reach === undefined ? {} : { reach }),
        stated: (body, freedom) => origin === undefined || !isLaid(origin, body, freedom) || origin.starts(body, freedom) !== "rest",
        ...prefix,
        masses: masses.value,
        solids,
        locks: movementLocks,
        ties,
        ...(near !== null
          ? { ...(guess === undefined ? {} : { guess, isAnswer }), near: nearAgain(origin!, near, openNow) }
          : interiorNear !== null
            ? { near: interiorNear }
            : {}),
      });
      if (!knot.success) return knot;
      const added: IAutoMovieStagingResult<ISolvedKnot> = add(unit, knot.value);
      if (!added.success) return added;
    }
    return { success: true, value: knots };

    /** Use the same opening as solveSecond, preferring an already solved knot. */
    function sameSources(target: ISolvedKnot): boolean {
      if (target.kept === undefined && target.openings === undefined)
        return true;
      // A clearance restart only reads a solved opening. Having a sample
      // at the same posture does not make the same restart available.
      for (const { moment, solved } of target.openings ?? [])
        if (
          (prefix.solvedAt(schedule.seconds[moment]!) !==
          undefined) !==
          solved
        )
          return false;
      for (const { moment, pose } of target.kept ?? []) {
        const at: number = schedule.seconds[moment]!;
        const known: ISolvedKnot | undefined = prefix.solvedAt(at);
        if (known !== undefined) {
          if (!samePlaces(pose, known.pose)) return false;
          continue;
        }
        const placed: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose(
          {
            passes,
            staging,
            pieces,
            framePieces,
            bodies: pose.bodies.map(({ body }) => body),
            second: at,
            side: "left",
          },
        );
        if (!placed.success || !samePlaces(pose, placed.value)) return false;
      }
      return true;
    }
  };
  /** Where a second of a hold begins that goes on from another one, or `null` for the movement itself. */
  function carryHeld(
    second: number,
    solvedAt: ReturnType<typeof solvedPrefix>["solvedAt"],
    participants: Int32Array | undefined,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose | null> {
    const source: IHeldSource | undefined = sources.get(second);
    const from: ISolvedKnot | undefined = source === undefined
      ? undefined
      : solvedAt(source.from);
    if (source === undefined || from === undefined)
      return { success: true, value: null };
    return carryHeldPose(
      timed, below.pieces, roots.open(source.unknowns, second, source.from), from, second, originalPieces, participants,
    );
  }

  const join = (
    all: readonly ISolvedKnot[],
  ): IAutoMovieStagingResult<ReturnType<typeof joinSpan>> => {
    const bent: ReturnType<typeof bendStretched> = bendStretched(
      timed,
      below,
      span,
      all,
      roots,
      plan,
    );
    return bent.success
      ? {
          success: true,
          value: joinSpan(timed, span, below.pieces, bent.value, below, roots),
        }
      : bent;
  };

  const grow = (
    all: ReturnType<typeof joinSpan>,
  ): IAutoMovieStagingResult<IMovement> =>
    playMovement(timed, {
      ...below,
      corrections: [...below.corrections, ...all.corrections],
    });
  // What an earlier call left as it is has been asked with its neighbours already.
  const settled: ReadonlySet<number> = new Set(knownBySecond.keys());
  const result = fitTogether();
  return result.success ? giveWay(result.value) : result;

  /** A turn out and back larger than both the endpoint change and the joint tolerance. */
  function changesFold(index: number, a: ISolvedKnot, knot: ISolvedKnot, b: ISolvedKnot, found?: Fold[]): boolean {
    const one = staging.statements[index]!;
    if (one.statement.type !== "relation" || one.statement.meet !== "frames" ||
      schedule.seconds[one.from]! > a.second || schedule.seconds[one.to]! < b.second) return false;
    let changed = false;
    for (const { body, coordinates } of timed.reads.statements[index]!.unknowns) {
      const left = a.pose.bodies.find((part) => part.body === body);
      const middle = knot.pose.bodies.find((part) => part.body === body);
      const right = b.pose.bodies.find((part) => part.body === body);
      if (!left || !middle || !right) continue;
      const { rig } = staging.bodies[body]!;
      for (const axis of coordinates) {
        const from = left.values[axis]!;
        const through = middle.values[axis]!;
        const to = right.values[axis]!;
        const excursion = Math.min(Math.abs(through - from), Math.abs(through - to));
        if (excursion <= Math.abs(to - from) ||
          excursion <= coordinateTolerance(rig, axis, staging.staging.tolerance)) continue;
        if (!found) return true;
        found.push({ second: knot.second, statement: index, body, axis, through,
          start: a.second, end: b.second });
        changed = true;
      }
    }
    return changed;
  }

  /**
   * A new join preserves both endpoint poses but changes every sample
   * between them. Index retained reads and changes of law once for each
   * set of knots, including sources read only by a later answer.
   */
  function protectedPoints(knots: readonly ISolvedKnot[]) {
    if (boundaries?.knots !== knots) {
      const points: number[] = [];
      if (handover !== undefined) points.push(handover);
      const goals: number[] = [];
      // Adjacent cubics need not evaluate a shared tangent identically.
      // If higher derivatives alone require the split and the rate alone
      // cannot, keep the second without fixing its fold. A distinct
      // incoming pose or a handover still fixes the knot below.
      const length = span.interval.end - span.interval.start;
      const bends: number[] = [];
      for (const { second, rate, acceleration, jerk } of span.bends ?? []) {
        if (rate === 0 || (straysAcross({ rate: 0, acceleration, jerk: jerk ?? 0 }, length) &&
          !straysAcross({ rate, acceleration: 0 }, length))) bends.push(second);
        else points.push(second);
      }
      for (const index of span.statements) {
        const resolved = staging.statements[index]!;
        const active = activeTime.statementInterval(resolved, schedule);
        if (active) {
          if (resolved.statement.type === "goal") goals.push(active.start, active.end);
          else points.push(active.start, active.end);
        }
        for (const { moment } of timed.reads.statements[index]!.values)
          points.push(schedule.seconds[moment]!);
      }
      for (const { interval } of below.locks ?? []) points.push(interval.start, interval.end);
      for (const { interval, bodies } of below.masses)
        if (interval.start < span.interval.end && span.interval.start < interval.end &&
          span.unknowns.some(({ body }) => bodies.includes(body))) points.push(interval.start, interval.end);
      for (const knot of knots) {
        if (knot.before || knot.openings?.length || knot.yields?.length || knot.carried?.length ||
          targetAt.has(knot.second)) points.push(knot.second);
        for (const { moment } of knot.kept ?? []) points.push(schedule.seconds[moment]!);
        for (const { moment, solved } of knot.openings ?? [])
          if (solved) points.push(schedule.seconds[moment]!);
      }
      // An ordinary goal requires its second, but can admit another pose at
      // that same second. Reads, locks, cuts and handovers still fix the pose.
      const fixed = new Set(points);
      points.push(...goals);
      const anchors = goals.length ? new Set(points) : fixed;
      for (const second of bends) points.push(second);
      for (const second of span.seconds) points.push(second);
      boundaries = { knots, points: points.sort((a, b) => a - b), anchors, fixed };
    }
    return boundaries;
  }

  /** A release or a load change can own the very endpoint of a rate gap. */
  function protectedAt(knots: readonly ISolvedKnot[], second: number): boolean {
    return protectedPoints(knots).anchors.has(second);
  }

  function protectedInside(knots: readonly ISolvedKnot[], from: number, to: number): boolean {
    const { points } = protectedPoints(knots);
    let lo = 0;
    let hi = points.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (points[mid]! <= from) lo = mid + 1;
      else hi = mid;
    }
    return lo < points.length && points[lo]! < to;
  }

  function isBetween(second: number): boolean {
    return (generated ??= new Set(work.between)).has(second);
  }

  function freeSplit(knots: readonly ISolvedKnot[], trial: ISolvedKnot, from: number, to: number): boolean {
    return isBetween(trial.second) && !protectedInside(knots, from, to);
  }

  function isSettled(one: ISolvedKnot): boolean {
    return one.parts.every((part) => part.stopped === "settled");
  }

  /**
   * The preceding split can already have turned back on this same joint.
   * Require the failed branch to remain outside its new neighbours and the
   * replacement cubic to have a derivative of one sign throughout.
   */
  function reverses(
    { statement, body, axis, through }: Fold,
    earlier: ISolvedKnot,
    a: ISolvedKnot,
    b: ISolvedKnot,
  ): boolean {
    if (schedule.seconds[staging.statements[statement]!.from]! > earlier.second ||
      a.parts.length > 1 || a.yields?.length || a.carried?.length || a.supported?.length ||
      (a.parts.length && !a.parts[0]!.answers.some((answer) => answer.statement === statement)) ||
      !span.unknowns.some((part) => part.body === body && part.coordinates.includes(axis))) return false;
    const prior = earlier.pose.bodies.find((part) => part.body === body);
    const left = a.pose.bodies.find((part) => part.body === body);
    const right = b.pose.bodies.find((part) => part.body === body);
    if (!prior?.rates || !left?.rates || !right?.rates || b.before) return false;
    const start = prior.values[axis]!;
    const from = left.values[axis]!;
    const to = right.values[axis]!;
    const tolerance = coordinateTolerance(staging.bodies[body]!.rig, axis, staging.staging.tolerance);
    const sign = Math.sign(to - start);
    const u = sign * prior.rates[axis]!;
    const v = sign * right.rates[axis]!;
    return sign * (start - from) > tolerance && sign * (from - through) > Math.max(tolerance, Math.abs(to - from)) &&
      u > 0 && sign * left.rates[axis]! > 0 && v > 0 &&
      3 * Math.abs(to - start) / (b.second - earlier.second) > u + v;
  }

  /**
   * A failed trial does not prescribe a key. Keep only the missed joint
   * values while the same movement is refined. Later subdivisions can add
   * a reversal beside an already rejected split without trying it again.
   */
  function discardSplits(knots: readonly ISolvedKnot[], omitted: Set<number>, failed: Fold[]): void {
    const past = failed.length;
    let consumed: Set<number> | undefined;
    let next = 0;
    for (let i = 1; i < knots.length; ++i) {
      const a = knots[i - 1]!;
      const b = knots[i]!;
      const earlier = knots[i - 2];
      while (next < past && failed[next]!.second < b.second) {
        const fold = failed[next++]!;
        // A prior rejection is evidence only within its original gap.
        if (!earlier || fold.second <= a.second || earlier.second < fold.start || b.second > fold.end ||
          !isSettled(earlier) || !isSettled(a) || !isSettled(b) || omitted.has(earlier.second) ||
          !reverses(fold, earlier, a, b) || !freeSplit(knots, a, earlier.second, b.second)) continue;
        omitted.add(a.second);
        (consumed ??= new Set()).add(fold.second);
      }
      if (i + 1 === knots.length || b.parts.length !== 1 || b.parts[0]!.stopped === "settled") continue;
      const after = knots[i + 1]!;
      if (!isSettled(a) || !isSettled(after) || !freeSplit(knots, b, a.second, after.second)) continue;
      const first = failed.length;
      for (const { statement, outcome } of b.parts[0]!.answers)
        if (outcome.type !== "met" && span.statements.includes(statement) &&
          changesFold(statement, a, b, after, failed)) break;
      if (failed.length === first) continue;
      if (earlier && isSettled(earlier) && !omitted.has(earlier.second) &&
        freeSplit(knots, a, earlier.second, after.second) &&
        failed.slice(first).some((fold) => reverses(fold, earlier, a, after))) {
        omitted.add(a.second);
        failed.length = first;
      }
      omitted.add(b.second);
    }
    if (past && past < failed.length) failed.sort((a, b) => a.second - b.second);
    // A failed trial explains at most one adjacent reversal.
    if (consumed) {
      let count = 0;
      for (const fold of failed)
        if (!consumed.has(fold.second)) failed[count++] = fold;
      failed.length = count;
    }
  }

  function fitTogether(): IAutoMovieStagingResult<ISpanWork> {
    const result = fit();
    if (!result.success) return result;

    // No subdivision can bridge a gap wider than a joint can travel, or one over which it
    // would have to gain its way or its rate faster than it may. Reopen both
    // neighbours once, without consuming another division or reusing either answer.
    const { knots, unreachable = [] } = result.value;
    const strains = travel?.strained(knots) ?? [];
    const strained = strains.filter(({ start, end }) =>
      !settled.has(start) || !settled.has(end));
    const endpoints = new Set(
      [...unreachable, ...strained].flatMap(({ start, end }) => [start, end]),
    );
    if (endpoints.size === 0) return result;
    for (const [i, knot] of knots.entries()) {
      if (endpoints.has(knot.second))
        reopen.set(knot.second, [knots[i - 1], knots[i + 1]]);
    }
    knownBySecond.clear();
    // In the first group the movement below is unchanged. An independent
    // answer there cannot read a reopened neighbour. Later groups may read
    // a changed lock and interior solves read the new joined movement.
    const first = groupsBelow()[0];
    if (first !== undefined) {
      const independent = new Set(first);
      const firstChanged = span.seconds.some((second) => reopen.has(second));
      for (const knot of knots) {
        if ((independent.has(knot.second) || (!firstChanged && isBetween(knot.second))) &&
          !reopen.has(knot.second) && hasRates(knot) &&
          !sources.has(knot.second) && !knot.kept?.length && !knot.openings?.length)
          knownBySecond.set(knot.second, knot);
      }
    }
    preserving = new Map(knots.map((knot) => [knot.second, knot]));
    const again = fit(result.value);
    preserving = undefined;
    if (!again.success) return again;
    if (lostContact) {
      lostContact = false;
      return result;
    }
    if (!keepsContacts(knots, again.value.knots)) return result;
    if (unreachable.length > 0) return again;
    // More time also takes away what only the rates miss, so no pose gives up what it
    // meets for it. Another fold of the same contact, or a free joint, costs nothing.
    return countMissed(again.value.knots) <= countMissed(knots) &&
      travel!.strained(again.value.knots).length < strains.length
      ? again
      : result;
  }

  /**
   * Let a neighbour give way that a limited speed keeps too near to the poses between.
   *
   * The seconds that lead the movement are solved first, and one between them stays within reach of them. Where a joint
   * would have to be faster than it may near such a second, as the knee of a leg that pushes off to its full length, each
   * pose between would leave its contact for the way to that one posture. So those poses are solved once without that
   * neighbour, and the neighbour within reach of them. The answer that misses less in all of them counts, also where a
   * joint then gains its speed faster than it may: more time takes that away, and the check of the movement tells it.
   */
  function giveWay(work: ISpanWork): IAutoMovieStagingResult<ISpanWork> {
    let knots: readonly ISolvedKnot[] = work.knots;
    let grown: IMovement | null = null;
    // A strained gap has already had both neighbours reopened by fitTogether.
    // Extending the same retry through its next neighbour can disturb an
    // independent pose and makes the solve grow past the measured gap.
    for (const { by, run } of travel?.pressed(knots, (second) => isBetween(second) && !reopen.has(second)) ?? []) {
      if (reopen.has(by) || run.every((second) => settled.has(second))) continue;
      const { fixed } = protectedPoints(knots);
      if (fixed.has(by) || run.some((second) => fixed.has(second))) continue;
      // Behind the begin of a lock a leading second reads what those before it have led.
      if (!isBetween(by) && groupsBelow().length > 1) continue;
      if (grown === null) {
        const movement: IAutoMovieStagingResult<IMovement> = grow(work);
        if (!movement.success) return movement;
        grown = movement.value;
      }
      let released: readonly ISolvedKnot[] = knots.filter(({ second }) => second !== by && !run.includes(second));
      for (const second of [...run, by]) {
        knownBySecond.delete(second);
        reopen.set(second, [undefined, undefined]);
        const own: IAutoMovieStagingResult<readonly ISolvedKnot[]> = solve(
          [second],
          isBetween(second) ? grown : below,
          released,
        );
        if (!own.success) return own;
        released = [...released, ...own.value].sort((a, b) => a.second - b.second);
      }
      if (keepsContacts(knots, released) &&
        compareScores(scoreKnots(staging, released), scoreKnots(staging, knots)) < 0)
        knots = released;
    }
    if (knots === work.knots) return { success: true, value: work };
    const joined: ReturnType<typeof join> = join(knots);
    return joined.success
      ? { success: true, value: { ...work, ...joined.value, knots, unreachable: travel!.unreachable(knots) } }
      : joined;
  }

  /** A smaller total miss cannot replace a settled contact with a missing or failed read. */
  function keepsContacts(before: readonly ISolvedKnot[], after: readonly ISolvedKnot[]): boolean {
    const at = new Map(after.map((knot) => [knot.second, knot]));
    return before.every((knot) => keepsContact(knot, at.get(knot.second)));
  }

  function keepsContact(knot: ISolvedKnot, current: ISolvedKnot | undefined): boolean {
    if (current === knot) return true;
    const met = new Map<number, number>();
    for (const part of knot.parts)
      for (const { statement, outcome } of part.answers)
        if (outcome.type === "met" && staging.statements[statement]?.statement.type === "relation")
          met.set(statement, (met.get(statement) ?? 0) + 1);
    if (!met.size) return true;
    for (const part of current?.parts ?? [])
      for (const { statement, outcome } of part.answers) {
        const count = met.get(statement);
        if (count === undefined || outcome.type !== "met") continue;
        if (count === 1) met.delete(statement);
        else met.set(statement, count - 1);
      }
    return met.size === 0;
  }

  function fit(previous?: ISpanWork): IAutoMovieStagingResult<ISpanWork> {
    const first: IAutoMovieStagingResult<readonly ISolvedKnot[]> = solveFirst();
    if (!first.success) return first;
    if (lostContact && previous) return { success: true, value: previous };
    let knots: readonly ISolvedKnot[] = first.value;
    const keep: boolean =
      isSame && reopen.size === 0 &&
      !work.copied &&
      work.between.length > 0 &&
      knots.every((knot) => knownBySecond.get(knot.second) === knot) &&
      (canKeepJoin(work, knots, prior, knownBySecond, below) ||
        (work.corrections.length > 0 &&
          ((work.jointLimited === true && sameHolds()) || fixedBetweenKnots())));
    let joined: ReturnType<typeof join> = keep
      ? folds.size
        ? join(work.knots.filter((knot) => !folds.has(knot.second)))
        : { success: true, value: work }
      : join(knots);
    if (!joined.success) return joined;
    // A later subdivision may have retained a reading in a previously
    // rejected gap. Only reuse the rejection between its current neighbours.
    const unjoined = new Set<number>();
    if (isSame && !work.copied && !reopen.size && work.unjoined?.length) {
      let next = 0;
      for (const at of work.unjoined) {
        while (next < work.knots.length && work.knots[next]!.second < at) ++next;
        const left = work.knots[next - 1];
        const right = work.knots[next];
        if (left && right && at < right.second && !targetAt.has(at) && isBetween(at) &&
          !protectedInside(work.knots, left.second, right.second)) unjoined.add(at);
      }
    }
    const between = unjoined.size ? work.between.filter((second) => !unjoined.has(second)) : work.between;
    const failed = work.failedFolds?.filter(({ second, statement }) =>
      unjoined.has(second) && span.statements.includes(statement)) ?? [];
    // A spared second whose pose the joined way does not give is solved with the splits.
    const missed: number[] = [];
    let grownBy: IMovement | undefined;
    if (between.length > 0 || spared.size > 0) {
      const grown: IAutoMovieStagingResult<IMovement> = grow(joined.value);
      if (!grown.success) return grown;
      grownBy = grown.value;
    }
    for (const second of spared) {
      const met: IAutoMovieStagingResult<boolean> = meetsJoined(second, grownBy!, first.value);
      if (!met.success) return met;
      if (!met.value) missed.push(second);
    }
    const omitted: readonly number[] = [...spared].filter((second) => !missed.includes(second));
    const asked: readonly number[] = missed.length
      ? [...between, ...missed].sort((a, b) => a - b)
      : between;
    if (asked.length > 0) {
      const others: IAutoMovieStagingResult<readonly ISolvedKnot[]> = solve(
        asked,
        grownBy!,
        first.value,
      );
      if (!others.success) return others;
      if (lostContact && previous) return { success: true, value: previous };
      knots =
        [...first.value, ...others.value].sort((a, b) => a.second - b.second);
      discardSplits(knots, unjoined, failed);
      if (unjoined.size) knots = knots.filter(({ second }) => !unjoined.has(second));
      joined = join(knots);
      if (!joined.success) return joined;
    }
    return {
      success: true,
      value: {
        ...work,
        ...joined.value,
        knots,
        ...(omitted.length > 0 ? { omitted } : work.omitted && { omitted: undefined }),
        unjoined: unjoined.size ? [...unjoined].sort((a, b) => a - b) : undefined,
        failedFolds: failed.length ? failed : undefined,
        missedBoth: undefined,
        foldRuns: work.foldRuns && [],
        rateGaps: undefined,
        rateLimits: undefined,
        under: relevantUnder,
        unreachable: travel?.unreachable(knots) ?? [],
      },
    };
  }

  /**
   * Whether the movement with the correction through the other seconds already gives all that is asked at one that
   * nothing names, within what a solve counts as met. Nothing is searched, and what it would tell is told by the
   * check of the movement.
   */
  function meetsJoined(
    second: number,
    movement: IMovement,
    done: readonly ISolvedKnot[],
  ): IAutoMovieStagingResult<boolean> {
    const masses: ReturnType<typeof placeMasses> = placeMasses(timed, movement, second);
    if (!masses.success) return masses;
    const { pieces } = movement;
    let missed: boolean = false;
    const judged: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(
      { ...timed, passes: { ...passes, tell: () => {} } },
      {
        unit: `${staging.staging.id}/${nameSecond(timed, second)}/residual`,
        second,
        pieces,
        plan,
        open: roots.open(span.unknowns, second),
        stated: () => true,
        ...solvedPrefix(done),
        masses: masses.value,
        solids: solidsAt(timed, pieces, below.gaps ?? []),
        locks: movement.locks ?? holdLocks(timed, pieces),
        ties: followTies(timed, pieces, second),
        probe: () => { missed = true; },
      },
    );
    return judged.success ? { success: true, value: !missed } : judged;
  }

  /** Solve the seconds that are asked first, those outside of every lock before the others. */
  function solveFirst(): IAutoMovieStagingResult<readonly ISolvedKnot[]> {
    const seconds = landing ? new Float64Array(span.seconds.length + 1) : span.seconds;
    if (landing) {
      seconds[0] = cut;
      seconds.set(span.seconds, 1);
    }
    const grouped = landing
      ? groupLockedSeconds({ seconds, unknowns: span.unknowns }, locksBelow())
      : groupsBelow();
    // A source follows the source it depends on. Append in that order
    // without searching every group again for each held second.
    let groups = grouped;
    if (sources.size) {
      const destination = new Map<number, number[]>();
      groups = grouped.map((members) => {
        const ordered: number[] = [];
        for (const at of members) {
          if (sources.has(at)) destination.set(at, ordered);
          else ordered.push(at);
        }
        return ordered;
      });
      for (const at of sources.keys()) destination.get(at)?.push(at);
    }
    const done: ISolvedKnot[] = [];
    const prefix = solvedPrefix(done);
    let unchanged = knownBySecond.size > 0 && work.findings.length === 0;
    for (const seconds of groups) {
      if (lostContact) break;
      const led: ReturnType<typeof join> | null = done.length === 0
        ? null
        : join(done);
      if (led?.success === false) return led;
      // Retain each prefix join and its findings in opening order. Only a
      // new solve can consume the played prefix. When every member through
      // this group has its original pose and rates, solve would just copy
      // those knots. A later new solve still plays the entire prefix.
      unchanged &&= !led?.value.findings.length && seconds.every((second) => knownBySecond.has(second));
      if (unchanged) {
        for (const second of seconds) done.push(knownBySecond.get(second)!);
        continue;
      }
      const there: IAutoMovieStagingResult<IMovement> = led === null
        ? { success: true, value: below }
        : grow(led.value);
      if (!there.success) return there;
      const own: IAutoMovieStagingResult<readonly ISolvedKnot[]> = solve(
        seconds,
        there.value,
        null,
        done,
        prefix,
      );
      if (!own.success) return own;
    }
    return { success: true, value: done.sort((a, b) => a.second - b.second) };
  }

  /** A correction for one set of contacts must not guide a different set. */
  function sameHolds(): boolean {
    let held: boolean = false;
    for (const number of span.statements) {
      if (staging.statements[number]!.statement.type !== "relation") continue;
      const { start, end } = statementInterval(
        staging,
        schedule.seconds,
        number,
      );
      if (start > span.interval.start || end < span.interval.end) return false;
      held = true;
    }
    return held;
  }

  /**
   * A solved contact boundary gives each adjacent piece its own end and rate.
   * A later split is no such boundary. Neither a gap nor a change of contacts
   * inside an original piece can be guided by the earlier correction.
   */
  function fixedBetweenKnots(): boolean {
    if (work.knots.length <= span.seconds.length ||
      !span.unknowns.some(({ coordinates }) => coordinates.length > 0)) return false;
    const { start, end } = span.interval;
    const borders = new Set(span.seconds);
    const reaches = new Map<number, number>();
    for (const number of span.statements) {
      const resolved = staging.statements[number]!;
      if (resolved.statement.type !== "relation") continue;
      if (resolved.statement.meet !== "frames") return false;
      const held = activeTime.statementInterval(resolved, schedule);
      if (held === null || held.end <= start || held.start >= end) continue;
      if ((held.start > start && !borders.has(held.start)) ||
        (held.end < end && !borders.has(held.end))) return false;
      const hold = holdOf(staging, number);
      for (const axis of ["x", "y", "z"] as const) {
        const direction = hold[axis];
        if (direction === undefined || direction.type === "kept") continue;
        if (direction.type !== "held" || typeof direction.value !== "number")
          return false;
      }
      const from: number = Math.max(start, held.start);
      reaches.set(from, Math.max(reaches.get(from) ?? from, held.end));
    }
    let until: number = reaches.get(start) ?? start;
    for (const second of span.seconds) {
      if (second > until) break;
      until = Math.max(until, reaches.get(second) ?? second);
    }
    return until >= end;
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

/**
 * A small change at the start of a sweep may move a distant link across an
 * obstacle. Match the exact places of the bodies read, ignoring unrelated
 * bodies and rates that never enter the opening geometry.
 */
function samePlaces(
  source: IAutoMovieResolvedPose,
  current: IAutoMovieResolvedPose,
): boolean {
  return source.bodies.every(({ body, root, values, parted }) => {
    const found = current.bodies.find((other) => other.body === body);
    if (found === undefined || !sameValue(found.parted, parted)) return false;
    const { position, rotation } = found.root;
    return Object.is(root.position.x, position.x) && Object.is(root.position.y, position.y) &&
      Object.is(root.position.z, position.z) && Object.is(root.rotation.x, rotation.x) &&
      Object.is(root.rotation.y, rotation.y) && Object.is(root.rotation.z, rotation.z) &&
      Object.is(root.rotation.w, rotation.w) && values.length === found.values.length &&
      values.every((value, i) => Object.is(value, found.values[i]));
  });
}

/**
 * Agreement at the centre at one instant does not certify its velocity.
 * A new shared row requires a common pose and rate solve even if the
 * independently posed bodies already meet the position target.
 */
function joinsWriters(
  staging: ITimed["staging"],
  movesMass: ReturnType<typeof prepareSolvePlan>["movesMass"],
  { asked, carried }: ISolvedKnot,
  masses: NonNullable<Parameters<typeof solveSecond>[1]["masses"]>,
): boolean {
  if (asked.length < 2 && !carried?.length) return false;
  const separate = !carried?.length && masses.every(({ bodies }) => bodies.length === 1);
  for (const { bodies } of masses) {
    if (carried?.some(({ body }) => bodies.includes(body))) return true;
    let found = false;
    for (const part of asked) {
      if (!part.unknowns.some((one) => bodies.includes(one.body) &&
        (!separate || movesMass(staging.bodies[one.body]!.rig, one)))) continue;
      if (found) return true;
      found = true;
    }
  }
  return false;
}

/** A separate incoming pose must describe the same bodies with their own rates. */
function hasIncomingRates({ pose, before }: ISolvedKnot): boolean {
  return before === undefined || pose.bodies.every(({ body }, index) => {
    const left = before.bodies[index]?.body === body
      ? before.bodies[index]
      : before.bodies.find((one) => one.body === body);
    return left !== undefined && left.velocity !== null && left.rates !== null;
  });
}

/** How many answers of some knots do not meet what was asked. */
function countMissed(knots: readonly ISolvedKnot[]): number {
  return knots.reduce((sum, { parts }) => sum + parts.reduce((more, { answers }) =>
    more + answers.filter(({ outcome }) => outcome.type !== "met").length, 0), 0);
}

/** Whether a knot can supply both tangents to a join without another solve. */
function hasRates(knot: ISolvedKnot): boolean {
  return knot.pose.bodies.every(({ rates, velocity }) => rates !== null && velocity !== null) &&
    hasIncomingRates(knot);
}

/**
 * Keep the current roots and rates, but use the joint values that met the target.
 * Small turns within each joint's tolerance can add up to a large miss at the tip.
 * If a changed coordinate cannot be written by both solves, or a root has moved, ask again.
 */
function takeJoints(
  timed: ITimed,
  { second, pose, asked }: ISolvedKnot,
  there: IAutoMovieResolvedPose,
  unknowns: IAutoMovieResolvedSpan["unknowns"],
  locks: readonly ILocked[],
): IAutoMovieResolvedPose | null {
  let bodies: IAutoMovieResolvedPose.IBody[] | undefined;
  for (const [index, current] of there.bodies.entries()) {
    const { body } = current;
    const solved = pose.bodies.find((one) => one.body === body);
    if (solved === undefined) return null;
    // No angular tolerance bounds the displacement of an arbitrarily long
    // link. Opposite quaternion signs still give exactly the same rotation.
    const { position: a, rotation: r } = solved.root;
    const { position: b, rotation: s } = current.root;
    if (!Object.is(a.x, b.x) || !Object.is(a.y, b.y) || !Object.is(a.z, b.z)) return null;
    const sameRotation = (Object.is(r.x, s.x) && Object.is(r.y, s.y) &&
      Object.is(r.z, s.z) && Object.is(r.w, s.w)) ||
      (Object.is(r.x, -s.x) && Object.is(r.y, -s.y) &&
        Object.is(r.z, -s.z) && Object.is(r.w, -s.w));
    if (!sameRotation) return null;
    if (solved.values.length !== current.values.length) return null;
    if (solved.values.every((value, i) => Object.is(value, current.values[i])))
      continue;
    const open = unknowns.find((one) => one.body === body);
    if (open === undefined) return null;
    for (const [i, value] of solved.values.entries()) {
      if (Object.is(value, current.values[i])) continue;
      if (
        !open.coordinates.includes(i) ||
        isRated(timed, body, i, second) || isRolled(timed, body, i, second) ||
        !asked.some((part) => part.unknowns.some((one) => one.body === body && one.coordinates.includes(i))) ||
        locks.some((one) => one.body === body && one.coordinate === i && one.interval.start < second && second <= one.interval.end)
      ) return null;
    }
    bodies ??= [...there.bodies];
    bodies[index] = { ...current, values: solved.values };
  }
  return bodies === undefined ? there : { bodies };
}

/** The target with every coordinate at its rest that began where the movement stood. */
function fromRest(
  staging: ITimed["staging"],
  target: IPosedTarget,
): IPosedTarget {
  const { near, starts } = target;
  return {
    ...target,
    starts: (body, freedom) => (starts(body, freedom) === "given"
      ? "given"
      : "rest"),
    near: {
      bodies: near.bodies.map(
        (one): IAutoMovieResolvedPose.IBody => ({
          ...one,
          values: one.values.map((value, coordinate) =>
            starts(one.body, coordinate) === "movement"
              ? restNear(staging.bodies[one.body]!.rig, coordinate, value)
              : value,
          ),
        }),
      ),
    },
  };
}

/**
 * Count departure from the target's original start only on coordinates
 * this span can change. A closed ancestor already follows its own path.
 * Its descendants must see that movement when they solve their holds.
 */
function nearAgain(
  { laid, near }: IPosedTarget,
  there: IAutoMovieResolvedPose,
  open: IAutoMovieResolvedSpan["unknowns"],
): IAutoMovieResolvedPose {
  return {
    bodies: there.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const first: IAutoMovieResolvedPose.IBody | undefined = near.bodies.find((
        { body },
      ) => body === one.body);
      if (first === undefined) return one;
      const movable = open.find(({ body }) => body === one.body)?.coordinates;
      if (!movable?.length) return one;
      const writable = new Set(movable);
      let values: Float64Array | undefined;
      for (const { body, coordinates } of laid) {
        if (body !== one.body) continue;
        for (const coordinate of coordinates) {
          if (!writable.has(coordinate)) continue;
          values ??= one.values.slice();
          values[coordinate] = first.values[coordinate]!;
        }
      }
      return values ? { ...one, values } : one;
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
