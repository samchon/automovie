import type {
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedViolation,
  IAutoMovieStagingHeld,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IKeptGap } from "../edge-passing/IKeptGap";
import type { ILedAround } from "../edge-passing/ILedAround";
import { leadAround } from "../edge-passing/leadAround";
import { listPairs } from "../edge-passing/listPairs";
import { raiseFrames } from "../frame-adding/raiseFrames";
import { bodiesOfStep } from "../frame-owners/bodiesOfStep";
import type { IMassAsked } from "../mass-leading/IMassAsked";
import { findTipped } from "../mass-leading/findTipped";
import { SPAN_GROWTHS } from "../span-correcting/SPAN_GROWTHS";
import { correctSpans } from "../span-correcting/correctSpans";
import { isTooNear } from "../span-correcting/isTooNear";
import { isUnborne } from "../span-correcting/isUnborne";
import { uniteSpans } from "../span-correcting/uniteSpans";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import type { ICorrected } from "./ICorrected";
import type { ILooked } from "./ILooked";
import type { IMovement } from "./IMovement";
import type { IMovementScore } from "./IMovementScore";
import type { IRetimed } from "./IRetimed";
import type { IRetiming } from "./IRetiming";
import type { IRound } from "./IRound";
import type { ITimed } from "./ITimed";
import { compareScores } from "./compareScores";
import { isSameWay } from "./isSameWay";
import { moveRound } from "./moveRound";
import { relayCorrections } from "./relayCorrections";
import { runRounds } from "./runRounds";
import { scoreMovement } from "./scoreMovement";
import { valueOrBefore } from "./valueOrBefore";

/**
 * Move the masses of one step and correct its joints until both fit, and keep the best movement.
 *
 * The joints change where the mass lies and what they turn, and the mass changes where the
 * joints have to reach. So the masses are moved again over the corrected joints, but only while
 * something tips over: a load that lies elsewhere and still inside of the contacts breaks
 * nothing. Each repair begins at the same movement, so no correction lies on another one, and it is
 * asked with everything that was missed before it. It goes on only while all misses together fall.
 *
 * What comes too near something else is led around it over the moved masses, because their roots
 * carry everything that hangs on them. Where the corrected joints come too near again, a repair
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
 * @param stretch Asks for the time that the step still lacks, behind its corrections or, where none of them would
 *   save it, before them.
 * @param previous The last look before this step, also one at other seconds. What still stands of it is
 *   not tested again.
 * @param distances What was measured on the way to `led`.
 * @param first The masses as they are moved over `led`, where a caller has moved them already.
 */
export function settleStep(
  declared: ITimed,
  start: IMovement,
  led: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
  stretch: (
    violations: readonly AutoMovieKinematicsBaseChecking.IViolation[],
    when?: "before" | "behind",
  ) => IRetiming,
  previous: ILooked | null = null,
  distances: ILedAround["distances"] = null,
  first: ReturnType<typeof moveRound> = moveRound(
    declared,
    start,
    led,
    step,
    targets,
    "/0",
  ),
): IAutoMovieStagingResult<ISettled | IRetimed> {
  let played: number = 0;
  const settled: IAutoMovieStagingResult<
    { readonly type: "best"; readonly round: IStepRound; readonly ended: readonly IRound.IEnded[] } | IRetimed
  > = runRounds<IStepRound>({
    play,
    tell: declared.passes.tell,
    ...(declared.passes.debit && { debit: declared.passes.debit }),
  });
  if (!settled.success) return settled;
  if (settled.value.type === "again")
    return { success: true, value: settled.value };
  const { round, ended } = settled.value;
  round.release();
  return {
    success: true,
    value: {
      ...round.corrected,
      movement: raiseFrames(declared, round.corrected.movement, step),
      type: "settled",
      held: round.held,
      rounds: [
        ...round.corrected.rounds,
        ...round.rounds,
        ...ended.flatMap((one) => stopped(declared, one, round)),
      ],
    },
  };

  function play(
    best: IStepRound | null,
  ): IAutoMovieStagingResult<IStepRound | IRetimed> {
    const lists: ILists = best?.lists ??
      { masses: [], gaps: led.gaps ?? [], spans: [], grown: 0, isLedAnew: false };
    // What was corrected under a root that goals led does not fit the way of its mass.
    const known: IMovement | null = best === null || lists.isLedAnew
      ? null
      : best.corrected.movement;
    const read: IMovement = known ?? led;
    const moved: ReturnType<typeof moveRound> = best === null
      ? first
      : moveRound(
          declared,
          start,
          read,
          step,
          targets,
          `/${++played}`,
          lists.masses,
          known?.corrections,
        );
    const { timed, release } = moved;
    const near: ILedAround["distances"] = best?.corrected.look.distances ??
      distances;
    // Without a detour the bodies stay on their own ways.
    const { movement: around, distances: measured }: ILedAround =
      best === null && !moved.isMoved
        ? { movement: { ...led, outside: moved.outside }, distances }
        : valueOrBefore(
            timed.passes,
            ["bodies", bodiesOfStep(timed, step)[0]!],
            leadAround(timed, moved.movement, step, lists.gaps, near),
            { movement: moved.movement, distances: near },
          );
    // Masses that settle where they were leave every solve as it was asked, unless a
    // span had to grow, a clearance gap or outside influence changed, or a body asks
    // its joints to move its centre under a fixed root.
    const isSettled: boolean = known !== null &&
      best!.corrected.larger.length === 0 &&
      around.outside === best!.laid.outside &&
      isSameGaps(best!.laid.gaps, around.gaps) &&
      !hasUnledMass(best!.laid.masses) &&
      !hasUnledMass(around.masses) &&
      isSameWay(timed.staging, best!.laid.pieces, around.pieces);
    const corrected: IAutoMovieStagingResult<ICorrected> = isSettled
      ? relayCorrections(timed, around, step, targets, best!.corrected, measured)
      : correctSpans(
          timed,
          around,
          step,
          targets,
          {
            growths: SPAN_GROWTHS - lists.grown,
            known: lists.spans,
            distances: measured,
            previous: best === null ? (previous?.look ?? null) : best.corrected.look,
            stretch: best === null
              ? (violations) => stretch(violations, "before")
              : null,
          },
        );
    if (!corrected.success) return corrected;
    const { movement, look: { checked, distances: heard, timing }, larger, grown, next } = corrected.value;
    if (next !== undefined)
      return { success: true, value: { ...next, look: corrected.value.look } };
    const stretched: IRetiming = stretch(timing.violations);
    if (stretched.next !== null)
      return { success: true, value: { ...stretched.next, look: corrected.value.look } };
    timing.findings.forEach((finding) => timed.passes.tell(finding));

    // Nothing of this movement changes any more. One that is no better ends the rounds, so nobody reads what a repair
    // of it would be asked with.
    const score: IMovementScore = scoreMovement(timed.staging, checked, undefined, best?.score);
    if (best !== null && compareScores(score, best.score) >= 0)
      return { success: true, value: { ...best, score } };

    const tipped: ReturnType<typeof findTipped> = findTipped(
      timed,
      step,
      checked,
      lists.masses,
    );
    const { isLedAnew } = tipped;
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
      around.gaps ?? lists.gaps,
      heard,
      true,
    );
    return {
      success: true,
      value: {
        score,
        lists: {
          masses: tipped.asked,
          gaps: pairs.gaps,
          spans: isLedAnew
            ? []
            : larger.length === 0
              ? lists.spans
              : uniteSpans([...larger, ...lists.spans]),
          grown: isLedAnew ? 0 : lists.grown + grown,
          isLedAnew,
        },
        open: [
          ...(isMoved || isAsked || isLedAnew ? [{ kind: "momentum", misses: scoreMovement(timed.staging, checked, isUnborne) } as const] : []),
          ...(pairs.grown ? [{ kind: "clearance", misses: scoreMovement(timed.staging, checked, (
            miss,
          ) => isTooNear(timed.staging, miss)) } as const] : []),
        ],
        isRenewed: isLedAnew,
        corrected: corrected.value,
        // Compared with the way that was solved, so small shifts of several rounds never add up.
        laid: isSettled ? best!.laid : around,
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

  /**
   * Whether the mass of a body leads its root from the next round on, instead of the goals that settled its
   * way. That round begins as the first one does.
   */
  readonly isLedAnew: boolean;
}

/** One round with its movement. */
interface IStepRound extends IRound {
  /** What a repair of it is asked with. */
  readonly lists: ILists;

  readonly corrected: ICorrected;

  /** The movement on which its corrections were solved. */
  readonly laid: IMovement;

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
  readonly held: readonly IAutoMovieStagingHeld[];
}

/** Whether both movements ask for the same clearance gaps. */
function isSameGaps(
  a: IMovement["gaps"],
  b: IMovement["gaps"],
): boolean {
  const first: readonly IKeptGap[] = a ?? [];
  const second: readonly IKeptGap[] = b ?? [];
  return first.length === second.length &&
    first.every((one, index) => one === second[index]);
}

/** Whether any mass record asks the joints to shift a body's centre under a non-mass-led root. */
function hasUnledMass(masses: readonly IMovement.IMass[]): boolean {
  return masses.some(({ leads }) => leads === false);
}

/** Tell what is still missed of a kind when the work ends. */
function stopped(
  { staging }: ITimed,
  { kind, rounds, termination, attempts }: IRound.IEnded,
  { tipped, corrected }: IStepRound,
): readonly (IAutoMovieStagingReportRound & { readonly attempts: IRound.IAttempts })[] {
  const missed: readonly IAutoMovieResolvedViolation[] =
    kind === "momentum"
      ? tipped
      : corrected.look.checked.violations.filter((one) =>
          isTooNear(staging, one),
        );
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
      termination,
      attempts,
      remains: worst.remains,
    },
  ];
}
