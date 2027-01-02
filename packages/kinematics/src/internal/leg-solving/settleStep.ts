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
import { SPAN_GROWTHS } from "../span-correcting/SPAN_GROWTHS";
import { correctSpans } from "../span-correcting/correctSpans";
import { isTooNear } from "../span-correcting/isTooNear";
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
import { holdFindings } from "./holdFindings";
import { isSameWay } from "./isSameWay";
import { relayCorrections } from "./relayCorrections";
import { runRounds } from "./runRounds";
import { scoreMovement } from "./scoreMovement";
import { valueOrBefore } from "./valueOrBefore";

/**
 * Correct joints and explicit clearances of one step geometrically, keeping the best movement.
 *
 * Never shifts centers of mass or runs support-polygon / balance / momentum rounds.
 *
 * @param start The movement through the targets of the step.
 * @param led The same movement with the ways around what comes too near.
 * @param stretch Asks for the time that the step still lacks, behind its corrections or, where none of them would
 *   save it, before them.
 * @param previous The last look before this step, also one at other seconds. What still stands of it is
 *   not tested again.
 * @param distances What was measured on the way to `led`.
 */
export function settleStep(
  declared: ITimed,
  _start: IMovement,
  led: IMovement,
  step: number,
  targets: readonly IPosedTarget[],
  stretch: (
    violations: readonly AutoMovieKinematicsBaseChecking.IViolation[],
    when?: "before" | "behind",
  ) => IRetiming,
  previous: ILooked | null = null,
  distances: ILedAround["distances"] = null,
): IAutoMovieStagingResult<ISettled | IRetimed> {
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
      { gaps: led.gaps ?? [], spans: [], grown: 0 };
    const known: IMovement | null = best === null ? null : best.corrected.movement;
    const read: IMovement = known ?? led;
    const { timed, release } = holdFindings(declared);
    const near: ILedAround["distances"] = best?.corrected.look.distances ??
      distances;
    // Without a detour the bodies stay on their own ways.
    const { movement: around, distances: measured }: ILedAround =
      best === null
        ? { movement: led, distances }
        : valueOrBefore(
            timed.passes,
            ["bodies", bodiesOfStep(timed, step)[0]!],
            leadAround(timed, read, step, lists.gaps, near),
            { movement: read, distances: near },
          );
    const isSettled: boolean = known !== null &&
      best!.corrected.larger.length === 0 &&
      around.outside === best!.laid.outside &&
      isSameGaps(best!.laid.gaps, around.gaps) &&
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
    const { look: { checked, distances: heard, timing }, larger, grown, next } = corrected.value;
    if (next !== undefined)
      return { success: true, value: { ...next, look: corrected.value.look } };
    const stretched: IRetiming = stretch(timing.violations);
    if (stretched.next !== null)
      return { success: true, value: { ...stretched.next, look: corrected.value.look } };
    timing.findings.forEach((finding) => timed.passes.tell(finding));

    const score: IMovementScore = scoreMovement(timed.staging, checked, undefined, best?.score);
    if (best !== null && compareScores(score, best.score) >= 0)
      return { success: true, value: { ...best, score } };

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
          gaps: pairs.gaps,
          spans: larger.length === 0
            ? lists.spans
            : uniteSpans([...larger, ...lists.spans]),
          grown: lists.grown + grown,
        },
        open: pairs.grown
          ? [{ kind: "clearance", misses: scoreMovement(timed.staging, checked, (miss) => isTooNear(timed.staging, miss)) } as const]
          : [],
        isRenewed: false,
        corrected: corrected.value,
        laid: isSettled ? best!.laid : around,
        held: [],
        rounds: stretched.rounds,
        release,
      },
    };
  }
}

/** What the rounds of a step have found. Each list only grows. */
interface ILists {
  /** Pairs that came too near each other, with what is asked of them from then on. */
  readonly gaps: readonly IKeptGap[];

  /** Spans that had to grow, so that a later round begins with them. */
  readonly spans: readonly IAutoMovieResolvedSpan[];

  /** How often spans have grown in all rounds together. */
  readonly grown: number;
}

/** One round with its movement. */
interface IStepRound extends IRound {
  /** What a repair of it is asked with. */
  readonly lists: ILists;

  readonly corrected: ICorrected;

  /** The movement on which its corrections were solved. */
  readonly laid: IMovement;

  readonly held: readonly IAutoMovieStagingHeld[];

  /** Limits that ask for time and get none. */
  readonly rounds: readonly IAutoMovieStagingReportRound[];

  /** Tell what was found on the way to this movement. */
  readonly release: () => void;
}

/** The movement of a step, with what stood against its geometric statements. */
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

/** Tell what is still missed of a kind when the work ends. */
function stopped(
  { staging }: ITimed,
  { kind, rounds, termination, attempts }: IRound.IEnded,
  { corrected }: IStepRound,
): readonly (IAutoMovieStagingReportRound & { readonly attempts: IRound.IAttempts })[] {
  const missed: readonly IAutoMovieResolvedViolation[] =
    corrected.look.checked.violations.filter((one) => isTooNear(staging, one));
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
