import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { tellAt } from "../finding-placing/tellAt";
import { holdLocks } from "../joint-keeping/holdLocks";
import type { ICorrected } from "../leg-solving/ICorrected";
import type { ILook } from "../leg-solving/ILook";
import type { IMovement } from "../leg-solving/IMovement";
import type { IRetiming } from "../leg-solving/IRetiming";
import type { ITimed } from "../leg-solving/ITimed";
import { checkMovement } from "../leg-solving/checkMovement";
import { compareScores } from "../leg-solving/compareScores";
import { laterStretches } from "../leg-solving/laterStretches";
import { playMovement } from "../leg-solving/playMovement";
import { scoreMovement } from "../leg-solving/scoreMovement";
import { stretchesOf } from "../leg-solving/stretchesOf";
import { askLed } from "../mass-leading/askLed";
import { sameValue } from "../motion-measuring/sameValue";
import { repeatSolve } from "../span-recalling/repeatSolve";
import { tieCorners } from "../stated-ties/tieCorners";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import type { ISpanReach } from "./ISpanReach";
import type { ISpanWork } from "./ISpanWork";
import { askBefore } from "./askBefore";
import { coversSpan } from "./coversSpan";
import { cutSpans } from "./cutSpans";
import { leadsEveryLoad } from "./leadsEveryLoad";
import { leastApart } from "./leastApart";
import { lookUntil } from "./lookUntil";
import { mendableSpans } from "./mendableSpans";
import { planSpans } from "./planSpans";
import { prepareCorrections } from "./prepareCorrections";
import { prepareSpanReach } from "./prepareSpanReach";
import { relevantCorrections } from "./relevantCorrections";
import { sharedSolves } from "./sharedSolves";
import { solveSpan } from "./solveSpan";

/**
 * Correct what one step may move until no further solve would mend anything.
 *
 * Each round tests the movement as it would be played, chooses what is solved and lays the
 * difference on the movement. Within the step a correction never lies on another one of the
 * same joints: the spans are united first and are solved again from what was there before
 * the step. Spans that ask the same of the same movement are solved once.
 *
 * It ends by itself, because each time between two solved seconds is divided a counted number
 * of times, and spans grow a counted number of times. Each movement is laid on from the last one, so a
 * round lays only what its own spans change. What is then left is told. When a solve
 * finds nothing at all, the movement stays as the round before has left it. Of what the joining of
 * a span tells, only that of the corrections which stay is told.
 *
 * Where a limit asks for more time whatever is corrected, it is asked for at the first look, and nothing is
 * solved at the old seconds.
 *
 * Where a known cut calls something off, nothing is corrected behind what the way up to there still reads
 * (`lookUntil`), because the next leg plans it anew.
 *
 * @param step Number of the step. What earlier ones have finished is read and not moved.
 * @param targets The poses through which the movement was led.
 */
export function correctSpans(
  timed: ITimed,
  start: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
  { growths, known, previous = null, distances = null, stretch = null }: IFrom,
): IAutoMovieStagingResult<ICorrected> {
  const ids: readonly string[] = timed.staging.bodies.map(({ id }) => id);
  const until: number = lookUntil(timed, targets, timed.cut === null ? [] : askLed(timed, step));
  const larger: IAutoMovieResolvedSpan[] = [];
  // A correction changes no mass, no run and no gap of the start, so each span reads the same in every round.
  const reaches: Map<IAutoMovieResolvedSpan, ISpanReach> = new Map();
  const readReach = prepareSpanReach(timed, start);
  let releases: Map<number, number> | undefined;
  // A continuing contact ends with its law. Only an earlier return to the free drive has a release corner.
  for (const { meeting, outside, a, b } of timed.touches ?? []) {
    // A moving root can change the velocity of the plane as the other supports are solved.
    if (outside === undefined || !timed.staging.bodies[a.body]?.fixed || !timed.staging.bodies[b.body]?.fixed)
      continue;
    const goal = timed.staging.statements[outside]!;
    if (goal.to === timed.staging.statements[meeting]!.to) continue;
    (releases ??= new Map()).set(outside, timed.schedule.seconds[goal.to]!);
  }
  let works: readonly ISpanWork[] = [];
  // Only a join made here against the unchanged starting movement can
  // answer the endpoint part of the first refinement.
  const joined = new Map<IAutoMovieResolvedSpan, ISpanWork>();
  let movement: IMovement = start;
  let last: ILook | null = previous;
  let measured: ILook["distances"] | null = distances;
  // Where masses lead whatever weighs, no miss of the balance opens a span. A look then reads it only
  // where it decides something: a tie of all stronger ranks, or the movement that is returned.
  const defer: boolean = leadsEveryLoad(timed, start.masses, until);
  const balanceRank = AutoMovieKinematicsStagingReading.defaultRank({ of: "balance" });
  /** Read the balance that a look has put off. It goes on from that look, so everything else in it stands. */
  const complement = (
    movement: IMovement,
    look: ILook,
  ): IAutoMovieStagingResult<ILook> => {
    if (look.supported === undefined) return { success: true, value: look };
    const full = checkMovement(timed, movement, step, look, [], until, look.distances);
    if (!full.success) return full;
    last = full.value;
    measured = full.value.distances;
    return full;
  };
  // At a stretched contact a newly solved tangent may improve the
  // velocity at the knot but move the whole link outside its range
  // between knots. Keep the best complete attempt while the ordinary
  // subdivision budget explores the remaining gaps. The movement,
  // evidence and solved spans are one answer and must travel together.
  type Candidate = Pick<ICorrected, "movement" | "works" | "look">;
  let complete: Candidate | undefined;
  let incoming: ILook | undefined;
  let best: (Candidate & {
    readonly score: ReturnType<typeof scoreMovement>;
  }) | undefined;
  for (let grown: number = 0; ; ) {
    const looked: ReturnType<typeof checkMovement> = checkMovement(
      timed,
      movement,
      step,
      last,
      [],
      until,
      measured,
      defer,
    );
    if (!looked.success) return looked;
    let look: ILook = looked.value;
    last = look;
    measured = look.distances;
    let { checked } = look;
    const spans: readonly IAutoMovieResolvedSpan[] = mendableSpans(
      cutSpans(
        timed,
        step,
        checked,
        movement.locks ?? holdLocks(timed, movement.pieces),
      ),
      checked.violations,
      movement,
      targets,
      timed.staging.staging.tolerance,
    );
    if (stretch !== null && movement === start && spans.length > 0) {
      const asked: ReturnType<typeof askBefore> = askBefore(look, spans);
      const { next }: IRetiming = asked.length === 0
        ? { next: null, rounds: [] }
        : stretch(asked);
      if (next !== null) {
        const full = complement(movement, look);
        if (!full.success) return full;
        return { success: true, value: { movement, works, look: full.value, grown, larger, rounds: [], next } };
      }
    }
    const plan: ReturnType<typeof planSpans> = planSpans(
      works,
      spans,
      checked,
      grown < growths,
      ids,
      known,
      targets,
      timed.staging.staging.tolerance,
      (statement, within, worst, apart) =>
        tieCorners(
          { ...timed, pieces: look.pieces, tracks: look.tracks },
          statement,
          within,
          worst,
          apart,
        ),
      look.timing.splits,
      ({ unknowns }) => leastApart(timed.staging, unknowns),
      releases,
    );
    const needsScore: boolean =
      works.length > 0 &&
      (best !== undefined ||
        (plan.works !== null &&
          works.some(({ span }) =>
            span.statements.some((index) => timed.staging.statements[index]?.statement.type === "relation"),
          )));
    /** Whether a rank stronger than the balance already decides against this attempt. */
    const losesBefore = (against: ReturnType<typeof scoreMovement>): boolean => {
      const score = scoreMovement(timed.staging, checked, undefined, against);
      return score.length > 0 && score.at(-1)!.rank < balanceRank && compareScores(score, against) > 0;
    };
    if (plan.works === null ||
      (needsScore && !checked.untested.length && (best === undefined || !losesBefore(best.score)))) {
      const full = complement(movement, look);
      if (!full.success) return full;
      look = full.value;
      checked = look.checked;
    }
    // A lost measurement is not evidence that the miss went away. Keep
    // the last fully measured candidate until another complete check can
    // replace it. Without one, return the actual untested result below.
    if (!checked.untested.length) {
      if (!checked.violations.length ||
        (best && !plan.works && onlyLater(checked, best.look.checked))) best = undefined;
      else if (needsScore) {
        const score = scoreMovement(timed.staging, checked, undefined, best?.score);
        if (!best || compareScores(score, best.score) <= 0)
          best = { movement, works, look, score };
      }
      // Keep the incoming check for a hold lost in the first join. Its
      // deferred balance only matters if that loss survives refinement.
      if (movement === start && plan.works) incoming = look;
      complete = !best && plan.works ? { movement, works, look } : undefined;
    }
    const end = (): IAutoMovieStagingResult<ICorrected> => {
      let selected: Candidate | undefined = best;
      if (selected === undefined) {
        const full = complement(movement, look);
        if (!full.success) return full;
        selected = { movement, works, look: full.value };
        // An earlier attempt replaces a lost reading only where its own balance was read too.
        if (full.value.checked.untested.length && complete && complete.movement !== movement) {
          const earlier = complement(complete.movement, complete.look);
          if (!earlier.success) return earlier;
          if (!earlier.value.checked.untested.length) selected = { ...complete, look: earlier.value };
        }
      }
      const final = selected.look.checked;
      if (incoming && selected.movement !== start && !final.untested.length &&
        losesHold(final, incoming.checked) &&
        !onlyLater(final, incoming.checked)) {
        const earlier = complement(start, incoming);
        if (!earlier.success) return earlier;
        if (!earlier.value.checked.untested.length) {
          const against = best?.score ?? scoreMovement(timed.staging, final);
          const score = scoreMovement(timed.staging, earlier.value.checked, undefined, against);
          if (compareScores(score, against) < 0)
            selected = { movement: start, works: [], look: earlier.value };
        }
      }
      // ReportRound describes the attempts that actually ran. Its final
      // residual can differ from the retained movement's measured answers.
      // Findings from rejected joins, in contrast, belong to no answer.
      selected.works.forEach(({ findings }) =>
        findings.forEach((finding) => timed.passes.tell(finding)),
      );
      return {
        success: true,
        value: {
          movement: selected.movement, works: selected.works, look: selected.look,
          grown, larger, rounds: plan.ended,
        },
      };
    };
    // Subdividing a covered miss can leave the original window and growth
    // count unchanged. The plan still has work in that case. Only an empty
    // plan ends the search, and the retained movement must keep the look
    // that measured it even if the last subdivision made its score worse.
    if (plan.works === null) return end();
    if (plan.grown) {
      ++grown;
      larger.push(
        ...plan.works.map(({ span }) => span).filter((span) => works.some((
          one,
        ) => one.span !== span && coversSpan(span, one.span))),
      );
    }
    const stop = (
      failed: Extract<IAutoMovieStagingResult<unknown>, { readonly success: false }>,
      { span }: ISpanWork,
    ): IAutoMovieStagingResult<ICorrected> => {
      failed.errors.forEach(
        tellAt(timed.passes, ["bodies", span.unknowns[0]!.body]),
      );
      return end();
    };

    const next: ISpanWork[] = [...plan.works];
    const from: IMovement = movement.made === undefined
      ? start
      : { ...start, made: movement.made };
    const shared: ReturnType<typeof sharedSolves> = sharedSolves(
      timed,
      start,
      plan.works,
      checked,
      targets,
    );
    const { put, beside }: ReturnType<typeof prepareCorrections> = prepareCorrections(
      plan.works,
    );
    for (const [index, work] of plan.works.entries()) {
      if (works.includes(work)) continue;
      const taken: ISpanWork | null = shared(index, next);
      if (taken !== null) {
        next[index] = taken;
        put(index, taken.corrections);
        continue;
      }
      const { span } = work;
      const reachOf = (): ISpanReach => {
        const known: ISpanReach = reaches.get(span) ??
          readReach(span);
        reaches.set(span, known);
        return known;
      };
      const relevantOther: readonly IAutoMovieResolvedPieces[] = beside(
        index,
        work.between,
        reachOf,
      );
      const below: IAutoMovieStagingResult<IMovement> = relevantOther.length === 0
        ? { success: true, value: start }
        : playMovement(timed, {
            ...from,
            corrections: [...start.corrections, ...relevantOther],
          });
      if (!below.success) return stop(below, work);
      const prior = joined.get(span);
      joined.delete(span);
      const same = below.value === start;
      const reuseJoin = same && prior !== undefined && !work.copied &&
        prior.knots === work.knots && prior.corrections === work.corrections &&
        prior.under === work.under && prior.between.length === 0 && work.between.length > 0;
      const solve = (at: ITimed): IAutoMovieStagingResult<ISpanWork> =>
        solveSpan(
          at,
          below.value,
          { ...work, copied: false },
          targets,
          reachOf,
          reuseJoin ? prior : undefined,
        );
      const { replay } = timed;
      const solved: IAutoMovieStagingResult<ISpanWork> = replay === undefined
        ? solve(timed)
        : restore();

      function restore(): IAutoMovieStagingResult<ISpanWork> {
        const { pieces, locks, gaps, runs, masses, corrections, added, raised, moved, led, taken, outside } = below.value!;
        const through: number = Math.max(reachOf().end, ...work.between);
        const under: readonly IAutoMovieResolvedPieces[] = relevantCorrections(
          corrections,
          work.between,
          reachOf,
        );
        const held: boolean = work.under !== null && work.under.length === under.length &&
          work.under.every((one, index) => one === under[index]);
        const seconds: ReadonlySet<number> = new Set([
          ...span.seconds,
          ...work.between,
        ]);
        return repeatSolve(
          timed,
          replay!.now.spans,
          replay!.before?.spans,
          pieces,
          through,
          {
            step,
            work,
            reuseJoin,
            held,
            under,
            locks,
            gaps,
            masses,
            runs,
            raised,
            moved,
            led,
            taken,
            outside,
            added: added.pieces,
            parts: added.parts,
            targetSeconds: targets.map(({ second }) => second),
            targets: targets.filter(({ second }) => seconds.has(second)),
          },
          solve,
          (value) => ({ ...value, span, under }),
        );
      }
      if (!solved.success) return stop(solved, work);
      if (same && work.between.length === 0 && solved.value.span === span)
        joined.set(span, solved.value);
      next[index] = solved.value;
      put(index, solved.value.corrections);
    }
    const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...from,
      corrections: [...start.corrections, ...correctionsOf(next)],
    });
    if (!played.success) return stop(played, next[0]!);
    works = next;
    movement = played.value;
  }

  /** A relation missed for the first time anywhere along the joined movement. */
  function losesHold(
    final: AutoMovieKinematicsBaseChecking.IChecked,
    earlier: AutoMovieKinematicsBaseChecking.IChecked,
  ): boolean {
    let missed: Set<number> | undefined;
    for (const { statement } of final.violations) {
      if (timed.staging.statements[statement]?.statement.type !== "relation") continue;
      missed ??= new Set(earlier.violations.map((miss) => miss.statement));
      if (!missed.has(statement)) return true;
    }
    return false;
  }

  /**
   * A stationary follower can make a poorer fit of its leader look better
   * until the follower has had its own turn. Keep a fully solved leader
   * when every remaining miss has a later owner or was carried unchanged
   * from an independent, finished step. Leave the complete check
   * with the movement so the next step still has to answer every miss.
   */
  function onlyLater(
    { spans, violations }: AutoMovieKinematicsBaseChecking.IChecked,
    previous: AutoMovieKinematicsBaseChecking.IChecked,
  ): boolean {
    if (step + 1 >= timed.steps.length || !spans.length) return false;
    const now = new Set(stretchesOf(timed, step).map(({ body }) => body));
    const later = new Map<number, { start: number; end: number }[]>();
    for (const { body, interval } of laterStretches(timed, step)) {
      const list = later.get(body);
      if (list) list.push(interval);
      else later.set(body, [interval]);
    }
    const pending = new Set<number>();
    const earlier = new Set<number>();
    for (const span of spans) {
      if (!span.unknowns.length) return false;
      for (const { body } of span.unknowns) {
        const list = later.get(body);
        if (now.has(body)) return false;
        for (const index of span.violations) {
          const { worst } = violations[index]!;
          if (!list) earlier.add(index);
          else if (!list.some(({ start, end }) => start <= worst && worst <= end)) return false;
          pending.add(index);
        }
      }
    }
    if (pending.size !== violations.length) return false;
    // Both checks list misses in time and statement order. Match each
    // earlier miss once, even when its measurement was rebuilt.
    if (!earlier.size) return true;
    let cursor = 0;
    for (const [index, miss] of violations.entries()) {
      if (!earlier.has(index)) continue;
      while (cursor < previous.violations.length && !sameValue(previous.violations[cursor], miss))
        ++cursor;
      if (cursor === previous.violations.length) return false;
      ++cursor;
    }
    return true;
  }
}

/** From where the work on the spans of a step sets off. */
interface IFrom {
  /** How often a span may still grow after it was chosen first. */
  readonly growths: number;

  /** Larger spans that earlier rounds of the step have found. */
  readonly known: readonly IAutoMovieResolvedSpan[];

  /** The last look before this work, whatever it saw. What still stands of it is not tested again. */
  readonly previous?: ILook | null;

  /** Distances measured on the way to the start at the same declarations and times. */
  readonly distances?: ILook["distances"] | null;

  /** Asks for the time that no correction would save, before the first one. Absent, only what is left behind all of them asks. */
  readonly stretch?: ((
    violations: readonly AutoMovieKinematicsBaseChecking.IViolation[],
  ) => IRetiming) | null;
}

function correctionsOf(
  works: readonly ISpanWork[],
): readonly IAutoMovieResolvedPieces[] {
  return works.flatMap(({ corrections }) => corrections);
}
