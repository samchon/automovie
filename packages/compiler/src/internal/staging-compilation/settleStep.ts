import type {
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedViolation,
  IAutoMovieStagingHeld,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { ICorrected } from "./ICorrected";
import type { IKeptGap } from "./IKeptGap";
import type { IMassAsked } from "./IMassAsked";
import type { IMovement } from "./IMovement";
import type { IPosedTarget } from "./IPosedTarget";
import type { IRetimed } from "./IRetimed";
import type { IRetiming } from "./IRetiming";
import type { IRound } from "./IRound";
import type { ITimed } from "./ITimed";
import { SPAN_GROWTHS } from "./SPAN_GROWTHS";
import { bodiesOfStep } from "./bodiesOfStep";
import { correctSpans } from "./correctSpans";
import { findTipped } from "./findTipped";
import { holdFindings } from "./holdFindings";
import { isTooNear } from "./isTooNear";
import { leadAround } from "./leadAround";
import { limitsBelowAdded } from "./limitsBelowAdded";
import { listPairs } from "./listPairs";
import { measureOutside } from "./measureOutside";
import { moveMasses } from "./moveMasses";
import { raiseFrames } from "./raiseFrames";
import { runRounds } from "./runRounds";
import { scoreMovement } from "./scoreMovement";
import { uniteSpans } from "./uniteSpans";
import { valueOrBefore } from "./valueOrBefore";

/**
 * Move the masses of one step and correct its joints until both fit, and keep the best movement.
 *
 * The joints change where the mass lies and what they turn, and the mass changes where the
 * joints have to reach. So the masses are moved again over the corrected joints, but only while
 * something tips over: a load that lies elsewhere and still inside of the contacts breaks
 * nothing. Each round begins at the same movement, so no correction lies on another one.
 *
 * What comes too near something else is led around it over the moved masses, because their roots
 * carry everything that hangs on them. Where the corrected joints come too near again, a further round
 * asks for what was missing beside the gap.
 *
 * A limit of speed or acceleration that every way through the poses passes comes before the balance.
 * More time moves all later seconds, so what the masses would find at the old ones would be thrown away. Of what the rounds tell,
 * only that of the movement which is played is kept.
 *
 * What additions ask of frames is laid over that movement at the end, because it gives way to
 * everything that the rounds have settled.
 *
 * @param start The movement through the targets of the step.
 * @param led The same movement with the ways around what comes too near.
 * @param stretch Asks for the time that the step still lacks.
 * @param renew Gives the staging for the poses of another movement, because what a strike is asked for
 *   depends on its pose. Absent, it stays as it is.
 */
export function settleStep(
  declared: ITimed,
  start: IMovement,
  led: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
  stretch: (
    violations: readonly AutoMovieKinematicsBaseChecking.IViolation[],
  ) => IRetiming,
  renew: (movement: IMovement) => ITimed = () => declared,
): IAutoMovieStagingResult<ISettled | IRetimed> {
  let played: number = 0;
  const settled: IAutoMovieStagingResult<
    { readonly type: "best"; readonly round: IStepRound; readonly ended: readonly IRound.IEnded[] } | IRetimed
  > = runRounds<ILists, IStepRound>({
    lists: { masses: [], gaps: led.gaps ?? [], spans: [], grown: 0 },
    play,
    tell: declared.passes.tell,
  });
  if (!settled.success) return settled;
  if (settled.value.type === "again")
    return { success: true, value: settled.value };
  const { round, ended } = settled.value;
  round.release();
  const raised: ReturnType<typeof raiseFrames> = raiseFrames(
    round.timed,
    round.corrected,
    step,
  );
  return {
    success: true,
    value: {
      ...round.corrected,
      movement: raised.movement,
      look: raised.look,
      type: "settled",
      timed: round.timed,
      held: [...round.held, ...raised.held],
      rounds: [
        ...round.corrected.rounds,
        ...round.rounds,
        ...ended.flatMap((one) => stopped(declared, one, round)),
        ...raised.rounds,
      ],
    },
  };

  function play(
    best: IStepRound | null,
    lists: ILists,
  ): IAutoMovieStagingResult<IStepRound | IRetimed> {
    const read: IMovement = best?.corrected.movement ?? led;
    const own: ITimed = best === null ? declared : renew(read);
    const { timed, release } = holdFindings(own);
    // An influence is measured along the way that the bodies have now, so each round measures it again.
    const outside: IMovement["outside"] = measureOutside(
      timed,
      read,
      bodiesOfStep(timed, step),
      start.outside,
    );
    const begin: IMovement = outside === start.outside
      ? start
      : { ...start, outside };
    const place = ["bodies", bodiesOfStep(timed, step)[0]!] as const;
    // Without masses their roots stay on the first way, and without a detour the bodies on their own.
    const moved = valueOrBefore(
      timed.passes,
      place,
      moveMasses(
        timed,
        begin,
        read.pieces,
        step,
        targets,
        lists.masses,
        `/${played++}`,
      ),
      { movement: begin, held: [] },
    );
    const around: IMovement =
      best === null && moved.movement === begin
        ? { ...led, outside }
        : valueOrBefore(
            timed.passes,
            place,
            leadAround(timed, moved.movement, step, lists.gaps),
            moved.movement,
          );
    const corrected: IAutoMovieStagingResult<ICorrected> = correctSpans(
      timed,
      around,
      step,
      targets,
      {
        growths: SPAN_GROWTHS - lists.grown,
        known: lists.spans,
      },
    );
    if (!corrected.success) return corrected;
    const { movement, look: { checked, distances }, larger, grown } = corrected.value;
    const below: ReturnType<typeof limitsBelowAdded> = limitsBelowAdded(
      timed,
      movement,
      checked.violations,
    );
    const stretched: IRetiming = stretch(below.violations);
    if (stretched.next !== null)
      return { success: true, value: stretched.next };
    below.findings.forEach((finding) => timed.passes.tell(finding));

    const tipped: ReturnType<typeof findTipped> = findTipped(
      timed,
      step,
      checked,
      lists.masses,
    );
    const isMoved: boolean = tipped.violations.some(({ bodies }) =>
      movement.masses.some((mass) =>
        mass.bodies.some((body) => bodies.includes(body)),
      ),
    );
    const isAsked: boolean = tipped.asked.some(
      ({ body, interval: { start: from, end: to } }) =>
        !lists.masses.some((one) => one.body === body && one.interval.start <= from && to <= one.interval.end),
    );
    const pairs: ReturnType<typeof listPairs> = listPairs(
      timed,
      step,
      around.gaps ?? lists.gaps,
      distances.measured,
      true,
    );
    const nearer: readonly IRound.Kind[] = pairs.grown ? ["clearance"] : [];
    return {
      success: true,
      value: {
        score: scoreMovement(timed.staging, checked),
        lists: {
          masses: tipped.asked,
          gaps: pairs.gaps,
          spans: larger.length === 0
            ? lists.spans
            : uniteSpans([...larger, ...lists.spans]),
          grown: lists.grown + grown,
        },
        grown: [...(isAsked ? ["momentum" as const] : []), ...nearer],
        open: [...(isMoved || isAsked ? ["momentum" as const] : []), ...nearer],
        timed: own,
        corrected: corrected.value,
        held: moved.held,
        tipped: tipped.violations,
        rounds: stretched.rounds,
        release,
      },
    };
  }
}

/** What the rounds of a step have found. Each list only grows. */
interface ILists {
  /** Bodies on a known way that their contacts do not bear. */
  readonly masses: readonly IMassAsked[];

  /** Pairs that came too near each other, with what is asked of them from then on. */
  readonly gaps: readonly IKeptGap[];

  /** Spans that had to grow, so that a later round begins with them. */
  readonly spans: readonly IAutoMovieResolvedSpan[];

  /** How often spans have grown in all rounds together. */
  readonly grown: number;
}

/** One round with its movement. */
interface IStepRound extends IRound<ILists> {
  /** The staging as it was solved. */
  readonly timed: ITimed;

  readonly corrected: ICorrected;
  readonly held: readonly IAutoMovieStagingHeld[];

  /** What its contacts do not bear. */
  readonly tipped: readonly IAutoMovieResolvedViolation[];

  /** Limits that ask for time and get none. */
  readonly rounds: readonly IAutoMovieStagingReportRound[];

  /** Tell what was found on the way to this movement. */
  readonly release: () => void;
}

/** The movement of a step, with what stood against the places of its masses. */
interface ISettled extends ICorrected {
  readonly type: "settled";

  /** The staging as it was solved for this movement. */
  readonly timed: ITimed;
  readonly held: readonly IAutoMovieStagingHeld[];
}

/** Tell what is still missed of a kind whose rounds were used up. */
function stopped(
  { staging }: ITimed,
  { kind, rounds }: IRound.IEnded,
  { tipped, corrected }: IStepRound,
): readonly IAutoMovieStagingReportRound[] {
  const missed: readonly IAutoMovieResolvedViolation[] =
    kind === "momentum"
      ? tipped
      : kind === "clearance"
        ? corrected.look.checked.violations.filter((one) =>
            isTooNear(staging, one),
          )
        : [];
  if (missed.length === 0) return [];
  const worst = missed.reduce(
    (one, other) => (other.remains.value < one.remains.value ? other : one),
  );
  return [
    {
      work: kind,
      bodies: [
        ...new Set(missed.flatMap(({ bodies }) => Array.from(bodies, (body) => staging.bodies[body]!.id))),
      ],
      interval: {
        start: Math.min(...missed.map(({ interval }) => interval.start)),
        end: Math.max(...missed.map(({ interval }) => interval.end)),
      },
      rounds,
      remains: worst.remains,
    },
  ];
}
