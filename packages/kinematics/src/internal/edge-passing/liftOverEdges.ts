import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { readPose } from "../frame-moving/readPose";
import { curveStretch } from "../least-work/curveStretch";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { decidingSeconds } from "../schedule-setting/decidingSeconds";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { joinSpan } from "../span-correcting/joinSpan";
import { sharesUnknown } from "../span-correcting/sharesUnknown";
import { uniteUnknowns } from "../span-correcting/uniteUnknowns";
import { nameSecond } from "../staging-opening/nameSecond";
import { solveSecond } from "../target-solving/solveSecond";
import type { IEdgeLift } from "./IEdgeLift";
import type { IOpenedLift } from "./IOpenedLift";
import { findEdgeLifts } from "./findEdgeLifts";
import { openForLift } from "./openForLift";
import { wishLifts } from "./wishLifts";

/**
 * Lift what leaves a contact, and what comes to one, by the clearance that the relation states there.
 *
 * The difference from the movement has value and rate zero at the contacts. A joint already moving
 * through an isolated clearance point can pass through it without a second acceleration. A lift
 * from rest or one shared with other demands keeps the rate below it. Where the movement is high
 * enough already nothing is added.
 *
 * Everything else that holds at such a second goes on holding, because the pose there is solved with
 * it. What no pose reaches is told with the metres that are missing, and the nearest pose is played.
 *
 * @param movement The movement through the targets of the step.
 * @param step Number of the step.
 */
export function liftOverEdges(
  timed: ITimed,
  movement: (Pick<IMovement, "pieces" | "runs"> & Partial<Pick<IMovement, "led">>) | IMovement,
  step: number,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const { passes, staging, schedule: { seconds } } = timed;
  const { pieces } = movement;
  // A laid base already has stated curves but no mass ranges or corrections to replay.
  const fullMovement: IMovement | undefined = "masses" in movement ? movement : undefined;
  const led: readonly IMovement.ILed[] = movement.led ?? [];
  const lifts: ReturnType<typeof findEdgeLifts> = findEdgeLifts(
    timed,
    movement,
    step,
  );
  const findings: IPasses.IFinding[] = [...findingsOf(lifts)];
  const sections: readonly IRootSection[] = lifts.value.length === 0 ? [] : rootSections(timed, true);
  const departures: IAutoMovieResolvedPieces[] = [];
  for (const { lifts: own, interval, unknowns } of groupLifts(lifts.value)) {
    if (unknowns.length === 0) {
      own.forEach((lift) => tellLow(lift, lift.height));
      continue;
    }
    const { start, end } = interval;
    const inner: readonly number[] = [
      ...own.flatMap((lift) => [lift.second, lift.interval.start, lift.interval.end]),
      ...decidingSeconds(timed, unknowns),
    ].filter((second) => start < second && second < end);
    const knots: ISolvedKnot[] = [];
    const moments: number[] = [...new Set([...inner, ...(own.some(({ lasts }) => lasts) ? [end] : [])])]
      .sort((a, b) => a - b);
    for (const second of moments) {
      const knot: IAutoMovieStagingResult<ISolvedKnot> = solve(own, second, moments.length === 1);
      if (knot.success) knots.push(knot.value);
      else findings.push(...findingsOf(knot));
    }
    if (knots.length === 0) continue;
    const joined: ReturnType<typeof joinSpan> = joinSpan(
      timed,
      {
        interval,
        violated: { start: knots[0]!.second, end: knots.at(-1)!.second },
        unknowns,
        between: "clear",
      },
      pieces,
      knots,
      fullMovement,
    );
    findings.push(...joined.findings);
    departures.push(...joined.corrections);
  }
  return answerWith(departures, findings);

  /** Lifts that share an unknown while both act, with everything that any of them moves. */
  function groupLifts(all: readonly IEdgeLift[]): readonly IGroup[] {
    let groups: readonly IGroup[] = [];
    for (const lift of all) {
      const { moved, open }: ReturnType<typeof openForLift> = openForLift(
        timed,
        pieces,
        lift.statement,
        lift.second,
        led,
        sections,
      );
      const alone: IGroup = {
        lifts: [{ ...lift, open }],
        interval: lift.interval,
        unknowns: moved,
      };
      const isBeside = (group: IGroup): boolean => overlapInTime(group.interval, alone.interval) &&
        sharesUnknown(group.unknowns, moved);
      const near: readonly IGroup[] = [...groups.filter(isBeside), alone];
      groups = [
        ...groups.filter((group) => !isBeside(group)),
        {
          lifts: near.flatMap((group) => group.lifts),
          interval: { start: Math.min(...near.map((group) => group.interval.start)), end: Math.max(...near.map((
            group,
          ) => group.interval.end)) },
          unknowns: uniteUnknowns(near.flatMap((group) => group.unknowns)),
        },
      ];
    }
    return groups;
  }

  /** Solve one second near the movement, with the height that each lift has there. */
  function solve(
    own: readonly IOpenedLift[],
    second: number,
    alone: boolean,
  ): IAutoMovieStagingResult<ISolvedKnot> {
    const side: AutoMovieCompilerSide = second === seconds[1]
      ? "left"
      : "right";
    const near: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: staging.bodies.keys(),
      second,
      side,
    });
    if (!near.success) return near;
    const wished: ReturnType<typeof wishLifts> = wishLifts(
      timed,
      movement,
      own,
      second,
    );
    if (!wished.success) return wished;
    const asked: readonly number[] = wished.value.statements;
    const acting: readonly IOpenedLift[] = own.filter(
      (_, index) => asked[index] !== -1,
    );
    const open: readonly IAutoMovieResolvedPart.IUnknown[] = uniteUnknowns(
      acting.flatMap(
        (lift: IOpenedLift): readonly IAutoMovieResolvedPart.IUnknown[] => lift.second === second ? lift.open :
          openForLift(timed, pieces, lift.statement, second, led, sections).open,
      ),
    );
    if (open.length === 0)
      return { success: true, value: { second, pose: near.value, asked: [], parts: [] } };
    const solved: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(
      wished.value.timed,
      {
        unit: `${staging.staging.id}/${nameSecond(timed, second)}/lift`,
        second,
        pieces,
        open,
        stated: () => true,
        solved: [],
        needed: asked.filter((statement) => statement !== -1),
        near: near.value,
      },
    );
    if (!solved.success) return solved;
    const { value: knot }: { readonly value: ISolvedKnot } = solved;
    own.forEach((lift, index) => {
      if (lift.second !== second) return;
      const outcome: IAutoMovieStagingOutcome | undefined = knot.parts
        .flatMap(({ answers }) => answers)
        .find((answer) => answer.statement === asked[index])?.outcome;
      if (outcome?.type !== "met")
        tellLow(lift, outcome !== undefined && "remains" in outcome ? outcome.remains.value : lift.height);
    });
    // Only a single free interior point leaves the tangent undecided by other demands.
    const pass: IEdgeLift | undefined = own.length === 1 && alone && !own[0]!.lasts &&
      !knot.asked.some((part) => part.statements.some((index) => index < staging.statements.length))
      ? own[0] : undefined;
    const bodies: readonly IAutoMovieResolvedPose.IBody[] = knot.pose.bodies.map(
      (one): IAutoMovieResolvedPose.IBody => {
        const below: IAutoMovieResolvedPose.IBody | undefined = near.value.bodies.find(
          ({ body }) => body === one.body,
        );
        if (below === undefined) return one;
        let rates: Float64Array | null = below.rates;
        if (pass !== undefined && rates !== null) {
          const curves: IAutoMovieResolvedPieces["coordinates"] | undefined = pieces.find((entry) => entry.body === one.body &&
            entry.interval.start <= pass.interval.start && pass.interval.end <= entry.interval.end)?.coordinates;
          if (curves !== undefined)
            for (const coordinate of rates.keys()) {
              const rate: number = rates[coordinate]!;
              const curve: IAutoMovieStagedCurve | null = curves[coordinate]!;
              if (rate === 0 || curve === null || one.values[coordinate] === below.values[coordinate]) continue;
              const next: number = throughRate(curve, pass, one.values[coordinate]!, rate);
              if (next === rate) continue;
              if (rates === below.rates) rates = rates.slice();
              rates[coordinate] = next;
            }
        }
        return { ...one, velocity: below.velocity, rates };
      },
    );
    return { success: true, value: { ...knot, pose: { bodies } } };
  }

  function tellLow(
    { statement, edge, second }: IEdgeLift,
    missing: number,
  ): void {
    const { statement: relation } = staging.statements[statement]!;
    const clear: number = relation.type === "relation"
      ? (relation[edge]?.clear ?? 0)
      : 0;
    findings.push(
      placeFinding(staging, statement, stagingFinding({
        kind: "missed",
        segments: [edge, "clear"],
        value: missing,
        expected: `At least ${Number(clear.toPrecision(6))} m above the place of the contact at ${Number(second.toPrecision(6))} s`,
        reason: `The free frame stays ${Number(missing.toPrecision(6))} m below that height, because nothing that may move for it reaches it. The nearest pose is played.`,
        fix: "Ask for less height, let more joints move for the relation, or bring the body nearer.",
      })),
    );
  }
}

/**
 * Keep a rest-to-rest cubic moving through the lifted point with the least change in rate.
 *
 * On each side of the point, the derivative of the Hermite cubic is a quadratic with a zero
 * at the outer end. It keeps its sign up to three times the mean speed. It has a peak inside
 * the piece below 3/2 of that mean. Apply both conditions to the slower side to avoid reversal
 * on either side and leave at most one interior peak in the pair.
 */
function throughRate(
  curve: IAutoMovieStagedCurve,
  { interval, second }: IEdgeLift,
  value: number,
  rate: number,
): number {
  const span: ReturnType<typeof curveStretch> = curveStretch(curve, interval);
  if (span === null || span.coefficients[1] !== 0 ||
    Cubic.cubicRate(span.coefficients, 0, span.seconds) !== 0) return rate;
  const first: number = span.coefficients[0]!;
  const last: number = Cubic.cubicValue(span.coefficients, 0, span.seconds);
  const sign: number = rate > 0 ? 1 : -1;
  const slower: number = Math.min(
    (sign * (value - first)) / (second - interval.start),
    (sign * (last - value)) / (interval.end - second),
  );
  if (slower <= 0) return rate;
  return sign * Math.max(1.5 * slower, Math.min(Math.abs(rate), 3 * slower));
}

/** Lifts that move the same joints at the same time, so that they are found together. */
interface IGroup {
  readonly lifts: readonly IOpenedLift[];
  readonly interval: IAutoMovieMotionInterval;
  readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
}
