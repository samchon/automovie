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
import { moveMasses } from "../mass-leading/moveMasses";
import { measureOutside } from "../outside-influence/measureOutside";
import { SPAN_GROWTHS } from "../span-correcting/SPAN_GROWTHS";
import { correctSpans } from "../span-correcting/correctSpans";
import { isTooNear } from "../span-correcting/isTooNear";
import { uniteSpans } from "../span-correcting/uniteSpans";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import type { ICorrected } from "./ICorrected";
import type { ILook } from "./ILook";
import type { IMovement } from "./IMovement";
import type { IRetimed } from "./IRetimed";
import type { IRetiming } from "./IRetiming";
import type { IRound } from "./IRound";
import type { ITimed } from "./ITimed";
import { holdFindings } from "./holdFindings";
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
 * @param stretch Asks for the time that the step still lacks.
 * @param previous The preceding step's last check and the times it checked.
 * @param distances What was measured on the way to `led`.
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
  previous: { readonly timed: ITimed; readonly look: ILook } | null = null,
  distances: ILedAround["distances"] = null,
): IAutoMovieStagingResult<ISettled | IRetimed> {
  let played: number = 0;
  const settled: IAutoMovieStagingResult<
    { readonly type: "best"; readonly round: IStepRound; readonly ended: readonly IRound.IEnded[] } | IRetimed
  > = runRounds<IStepRound>({
    play,
    tell: declared.passes.tell,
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
    const { timed, release } = holdFindings(declared);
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
        known?.corrections,
      ),
      { movement: begin, held: [] },
    );
    const near: ILedAround["distances"] = best?.corrected.look.distances ?? distances;
    const { movement: around, distances: measured }: ILedAround =
      best === null && moved.movement === begin
        ? { movement: { ...led, outside }, distances }
        : valueOrBefore(
            timed.passes,
            place,
            leadAround(timed, moved.movement, step, lists.gaps, near),
            { movement: moved.movement, distances: near },
          );
    const corrected: IAutoMovieStagingResult<ICorrected> = correctSpans(
      timed,
      around,
      step,
      targets,
      {
        growths: SPAN_GROWTHS - lists.grown,
        known: lists.spans,
        distances: measured,
        // Start from the preceding check only while its clocks, reads and
        // opened locks stand. Loose motion and loads can change between steps.
        previous: best === null && previous?.timed === declared &&
          declared.requests.length === 0 &&
          previous.look.runs.length === 0 && around.runs.length === 0 &&
          !previous.look.forces?.length && around.outside.bodies.length === 0 &&
          around.outside.loads.length === 0 &&
          samePartition(previous.look.pieces, around.pieces)
          ? previous.look
          : null,
      },
    );
    if (!corrected.success) return corrected;
    const { movement, look: { checked, distances: heard, timing }, larger, grown } = corrected.value;
    const stretched: IRetiming = stretch(timing.violations);
    if (stretched.next !== null)
      return { success: true, value: stretched.next };
    timing.findings.forEach((finding) => timed.passes.tell(finding));

    const tipped: ReturnType<typeof findTipped> = findTipped(
      timed,
      step,
      checked,
      lists.masses,
    );
    const isLedAnew: boolean = tipped.asked.some(
      (one) => one.isLed && !lists.masses.includes(one),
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
      around.gaps ?? lists.gaps,
      heard,
      true,
    );
    return {
      success: true,
      value: {
        score: scoreMovement(timed.staging, checked),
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
          ...(isMoved || isAsked ? ["momentum" as const] : []),
          ...(pairs.grown ? ["clearance" as const] : []),
        ],
        isRenewed: isLedAnew,
        corrected: corrected.value,
        held: moved.held,
        tipped: tipped.violations,
        rounds: stretched.rounds,
        release,
      },
    };
  }
}

// Even an unrelated piece boundary cuts the sampling intervals of a statement.
// Detached links have their own curves outside the body curve comparison.
function samePartition(before: IMovement["pieces"], now: IMovement["pieces"]): boolean {
  return before.length === now.length && before.every((one, index) => {
    const other = now[index]!;
    return !one.parted?.length && !other.parted?.length &&
      one.body === other.body && one.holder === other.holder &&
      one.interval.start === other.interval.start && one.interval.end === other.interval.end;
  });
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

/** Tell what is still missed of a kind when the work ends. */
function stopped(
  { staging }: ITimed,
  { kind, rounds }: IRound.IEnded,
  { tipped, corrected }: IStepRound,
): readonly IAutoMovieStagingReportRound[] {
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
      remains: worst.remains,
    },
  ];
}
