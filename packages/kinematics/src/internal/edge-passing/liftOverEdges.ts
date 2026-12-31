import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations,
} from "@automovie/geometry";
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
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { foldAll } from "../leg-solving/foldAll";
import { sayAddress } from "../moment-times/sayAddress";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { decidingSeconds } from "../schedule-setting/decidingSeconds";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { joinSpan } from "../span-correcting/joinSpan";
import { sharesUnknown } from "../span-correcting/sharesUnknown";
import { uniteUnknowns } from "../span-correcting/uniteUnknowns";
import { nameSecond } from "../staging-opening/nameSecond";
import { prepareFrameQuestions } from "../target-solving/prepareFrameQuestions";
import { solveSecond } from "../target-solving/solveSecond";
import type { IEdgeLift } from "./IEdgeLift";
import type { ILiftedKnot } from "./ILiftedKnot";
import type { IOpenedLift } from "./IOpenedLift";
import { brakeLift } from "./brakeLift";
import { findEdgeLifts } from "./findEdgeLifts";
import { findLowBetween } from "./findLowBetween";
import { movesSame } from "./movesSame";
import { openForLift } from "./openForLift";
import { passLifted } from "./passLifted";
import { prepareLifts } from "./prepareLifts";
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
  const fullMovement: IMovement | undefined = "masses" in movement
    ? movement
    : undefined;
  const led: readonly IMovement.ILed[] = movement.led ?? [];
  const lifts: ReturnType<typeof findEdgeLifts> = findEdgeLifts(
    timed,
    movement,
    step,
    true,
  );
  const findings: IPasses.IFinding[] = [...findingsOf(lifts)];
  // Two heights that the base meets need no correction there, but can
  // still enclose a low. Keep them as anchors only for a gap that needs work.
  const needed = new Set(lifts.value.filter((lift) => lift.height > 0));
  const inside: IEdgeLift[] = [];
  for (const pair of pairLifts(lifts.value)) {
    if (pair[0].height === 0 && pair[1].height === 0) {
      const found = findLowBetween(timed, pieces, pieces, pair, []);
      if (!found.success) {
        findings.push(...findingsOf(found));
        continue;
      }
      if (found.value === null) continue;
      inside.push(found.value.lift);
    }
    needed.add(pair[0]);
    needed.add(pair[1]);
  }
  const sections: readonly IRootSection[] = needed.size === 0
    ? []
    : rootSections(timed, true);
  let ask: ReturnType<typeof prepareFrameQuestions> | undefined;
  const plan = needed.size ? prepareLifts(timed, pieces, sections) : undefined;
  const departures: IAutoMovieResolvedPieces[] = [];
  /** Lifts whose missing metres are told already. */
  const told: Set<IEdgeLift> = new Set();
  for (
    const { lifts: own, interval, unknowns } of
    groupLifts([...lifts.value.filter((one) => needed.has(one)), ...inside])
  ) {
    if (unknowns.length === 0) {
      for (const lift of own) if (lift.height > 0) tellLow(lift, lift.height);
      continue;
    }
    const { start, end } = interval;
    const inner: readonly number[] = [
      ...own.flatMap((lift) => [lift.second, lift.interval.start, lift.interval.end]),
      ...decidingSeconds(timed, unknowns),
    ].filter((second) => start < second && second < end);
    const solved: Map<number, ILiftedKnot> = new Map();
    const moments: number[] = [...new Set([...inner, ...(own.some(({ lasts }) => lasts) ? [end] : [])])]
      .sort((a, b) => a - b);
    for (const second of moments) {
      const knot: IAutoMovieStagingResult<ILiftedKnot> = solve(
        own,
        second,
        moments.length === 1,
      );
      if (knot.success) solved.set(second, knot.value);
      else findings.push(...findingsOf(knot));
    }
    if (solved.size === 0) continue;
    const passed: IPassed[] = [];
    let joined: ReturnType<typeof joinSpan> = join();
    for (const pair of pairLifts(own)) {
      const lows: IOpenedLift[] = [];
      while (![...pair, ...lows].some((lift) => told.has(lift))) {
        const below = plan!.between(
          pair[0].statement, pair[1].statement, pair[0].second, pair[1].second, joined.corrections,
        );
        const lifted: ReturnType<typeof foldAll> = foldAll(timed, below, joined.corrections);
        const found: ReturnType<typeof findLowBetween> = lifted.success
          ? findLowBetween(timed, below, lifted.value, pair, [
              ...solved.keys(),
            ])
          : lifted;
        if (!found.success) {
          findings.push(...findingsOf(found));
          break;
        }
        if (found.value === null) break;
        const { lift, missing } = found.value;
        // A later pass has taken the height that was solved there.
        if (lows.some(({ second }) => second === lift.second)) {
          tellLow(lift, missing);
          break;
        }
        const { moved, open }: ReturnType<typeof openForLift> = openForLift(
          timed,
          pieces,
          lift.statement,
          lift.second,
          led,
          sections,
          plan,
        );
        const low: IOpenedLift = { ...lift, open };
        const knot: IAutoMovieStagingResult<ILiftedKnot> = solve(
          [...own, ...passed.flatMap((one) => one.lows), low],
          lift.second,
          false,
        );
        if (!knot.success) {
          findings.push(...findingsOf(knot));
          break;
        }
        lows.push(low);
        solved.set(lift.second, knot.value);
        const known: IPassed | undefined = passed.find(
          (one) => one.lows === lows,
        );
        if (known === undefined)
          passed.push({ lows, between: lift.interval, moved });
        joined = join();
      }
    }
    findings.push(...joined.findings);
    departures.push(...joined.corrections);

    /** Join the solved seconds, led through all of them where a frame was low between two heights. */
    function join(): ReturnType<typeof joinSpan> {
      const only = own.length === 1 && solved.size === 1 && !told.has(own[0]!)
        ? solved.get(own[0]!.second) : undefined;
      const braking = only && brakeLift(timed, pieces, unknowns, own[0]!, only);
      const knots: readonly ISolvedKnot[] = braking ?? passed.reduce<readonly ILiftedKnot[]>(
        (known, { between, moved }) => passLifted(known, between, interval, moved),
        [...solved.values()].sort((a, b) => a.knot.second - b.knot.second),
      ).map(({ knot }) => knot);
      return joinSpan(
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
    }
  }
  return answerWith(departures, findings);

  /** Lifts of one link behind a contact and before the next one, with the time from height to height. */
  function pairLifts<Lift extends IEdgeLift>(
    own: readonly Lift[],
  ): readonly (readonly [Lift, Lift])[] {
    const arrivals = new Map<number, Lift[]>();
    for (const lift of own) {
      if (lift.edge !== "begin") continue;
      const same = arrivals.get(lift.interval.start);
      if (same) same.push(lift);
      else arrivals.set(lift.interval.start, [lift]);
    }
    const pairs: [Lift, Lift][] = [];
    for (const one of own) {
      if (one.edge !== "end" || one.lasts) continue;
      for (const other of arrivals.get(one.interval.start) ?? [])
        if (
          one.second < other.second &&
          other.interval.end === one.interval.end &&
          movesSame(staging, one, other)
        )
          pairs.push([one, other]);
    }
    return pairs;
  }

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
        plan,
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
  ): IAutoMovieStagingResult<ILiftedKnot> {
    const side: AutoMovieCompilerSide = second === seconds[1]
      ? "left"
      : "right";
    const near: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: plan!.around(
        own.map(({ statement }) => statement), second,
        own.flatMap(({ open }) => open.map(({ body }) => body)),
      ).bodies,
      second,
      side,
    });
    if (!near.success) return near;
    ask ??= prepareFrameQuestions(timed);
    const wished: ReturnType<typeof wishLifts> = wishLifts(
      timed,
      movement,
      own,
      second,
      ask,
    );
    if (!wished.success) return wished;
    const asked: readonly number[] = wished.value.statements;
    const acting: readonly IOpenedLift[] = own.filter(
      (_, index) => asked[index] !== -1,
    );
    const open: readonly IAutoMovieResolvedPart.IUnknown[] = uniteUnknowns(
      acting.flatMap(
        (lift: IOpenedLift): readonly IAutoMovieResolvedPart.IUnknown[] =>
          lift.second === second
            ? lift.open
            : openForLift(timed, pieces, lift.statement, second, led, sections, plan).open,
      ),
    );
    if (open.length === 0)
      return { success: true, value: { knot: { second, pose: near.value, asked: [], parts: [] }, below: near.value } };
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
      if (lift.second !== second || lift.height === 0) return;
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
          const curves: IAutoMovieResolvedPieces["coordinates"] | undefined = pieces.find((
            entry,
          ) => entry.body === one.body &&
            entry.interval.start <= pass.interval.start && pass.interval.end <= entry.interval.end)?.coordinates;
          if (curves !== undefined)
            for (const coordinate of rates.keys()) {
              const rate: number = rates[coordinate]!;
              const curve: IAutoMovieStagedCurve | null = curves[coordinate]!;
              if (
                rate === 0 || curve === null || one.values[coordinate] === below.values[coordinate]
              )
                continue;
              const next: number = throughRate(
                curve, pass, one.values[coordinate]! - below.values[coordinate]!, rate,
                coordinateTolerance(staging.bodies[one.body]!.rig, coordinate, staging.staging.tolerance),
              );
              if (next === rate) continue;
              if (rates === below.rates) rates = rates.slice();
              rates[coordinate] = next;
            }
        }
        return { ...one, velocity: below.velocity, rates };
      },
    );
    return {
      success: true,
      value: { knot: { ...knot, pose: { bodies } }, below: near.value },
    };
  }

  function tellLow(
    lift: IEdgeLift,
    missing: number,
  ): void {
    if (told.has(lift)) return;
    told.add(lift);
    const { statement, edge, second, held }: IEdgeLift = lift;
    const holder: number = held === null
      ? -1
      : typeof held.by === "number"
        ? held.by
        : held.holder;
    const leads: string = holder === -1
      ? "its own stated way"
      : sayAddress(staging.statements[holder]!.address);
    const cause: string = held === null
      ? "nothing that may move for it reaches it"
      : `${leads} has ${staging.bodies[held.body]!.id} there, and the other side does not go either`;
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
        reason: `The free frame stays ${Number(missing.toPrecision(6))} m below that height, because ${cause}. The nearest pose is played.`,
        fix: "Ask for less height, let more joints move for the relation, or bring the body nearer.",
      })),
    );
  }
}

/**
 * Lead a rest-to-rest movement of any number of cubics smoothly through the lifted point.
 *
 * On each side the lift adds one Hermite cubic that rests at the outer end. The added rate gives the sum
 * one acceleration at the point, as in a cubic spline with clamped ends, which is the least acceleration
 * that leads through it. It is linear in the lift, so what holds for each joint holds for the frame that they lead.
 *
 * Beside an outer end the sum may go back only by what nobody sees. Where it would go farther, the rate stays
 * below the one that does so, and a low of the speed at the point goes first: one side of it is enough.
 *
 * @param lift What the lift adds to the value of the curve at the point.
 * @param seen Greatest difference of two values of the coordinate that are one.
 */
function throughRate(
  curve: IAutoMovieStagedCurve,
  { interval: { start, end }, second }: IEdgeLift,
  lift: number,
  rate: number,
  seen: number,
): number {
  const [first, last]: readonly [ICourse, ICourse] = [
    courseAt(curve, start, "right"),
    courseAt(curve, end, "left"),
  ];
  const still: number = ROUNDING * Math.abs(rate);
  if (Math.abs(first.rate) > still || Math.abs(last.rate) > still) return rate;
  const sign: number = rate > 0 ? 1 : -1;
  const ahead: number = sign * lift;
  const [before, behind]: readonly [number, number] = [
    second - start,
    end - second,
  ];
  const [left, right]: readonly [number, number] = [
    sign * courseAt(curve, second, "left").acceleration,
    sign * courseAt(curve, second, "right").acceleration,
  ];
  const [rising, falling]: readonly [number, number] = [
    (1.5 * ahead) / before - (left * before) / 4,
    (right * behind) / 4 - (1.5 * ahead) / behind,
  ];
  // At its own rate each side comes to the point without acceleration. Between both rates the two accelerations are one.
  const smooth: number = (behind * rising +
    before * falling) /
    (before +
    behind);
  /** How far the sum goes back beside an outer end, which is seen from there. */
  const backOf = (
    { acceleration, bend }: ICourse,
    turned: number,
    length: number,
  ): number => {
    const square: number = (sign *
      acceleration) / 2 +
      (3 * ahead -
      turned * smooth * length) / (length *
      length);
    const cube: number = turned * sign * bend +
      (turned * smooth * length -
      2 * ahead) / (length *
      length *
      length);
    const [begin, on]: readonly [number, number] = [
      turned * square,
      turned * cube,
    ];
    if (begin >= 0) return 0;
    return on > 0 ? (-4 * begin * begin * begin) / (27 * on * on) : Infinity;
  };
  if (Math.max(backOf(first, 1, before), backOf(last, -1, behind)) <= seen)
    return Math.abs(rate) + smooth > 0 ? rate + sign * smooth : rate;
  const passing: number = Math.min(rising, falling);
  const forward: number = Math.min(
    (3 * ahead) / before + (sign * first.acceleration * before) / 2,
    (-3 * ahead) / behind - (sign * last.acceleration * behind) / 2,
  );
  const next: number = Math.abs(rate) +
    Math.max(passing, Math.min(smooth, forward));
  return next > 0 ? sign * next : rate;
}

/** How a curve of one coordinate goes at a second as seen from one side. */
function courseAt(
  { times, coefficients, repeats }: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): ICourse {
  const { piece, seconds, outside }: ReturnType<typeof AutoMovieGeometryCubicPieceOperations.locateCurvePiece> = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    times,
    second,
    side,
    repeats?.count ?? 1,
  );
  return outside
    ? { rate: 0, acceleration: 0, bend: 0 }
    : {
        rate: AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, 4 * piece, seconds),
        acceleration: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, 4 * piece, seconds),
        bend: coefficients[4 * piece + 3]!,
      };
}

/** Share of the rate at the lifted point below which a rate at an outer end is a rest. It covers the rounding of binary64 at every scale. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -40);

interface ICourse {
  readonly rate: number;
  readonly acceleration: number;

  /** The factor of the cube of the time. */
  readonly bend: number;
}

/** Solved low places between two heights of one link. */
interface IPassed {
  readonly lows: IOpenedLift[];
  readonly between: IAutoMovieMotionInterval;
  readonly moved: readonly IAutoMovieResolvedPart.IUnknown[];
}

/** Lifts that move the same joints at the same time, so that they are found together. */
interface IGroup {
  readonly lifts: readonly IOpenedLift[];
  readonly interval: IAutoMovieMotionInterval;
  readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
}
