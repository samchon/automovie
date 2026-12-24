import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IEdgeLift } from "./IEdgeLift";
import type { IMovement } from "./IMovement";
import type { IPasses } from "./IPasses";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ITimed } from "./ITimed";
import { answerWith } from "./answerWith";
import { decidingSeconds } from "./decidingSeconds";
import { findEdgeLifts } from "./findEdgeLifts";
import { findingsOf } from "./findingsOf";
import { joinSpan } from "./joinSpan";
import { nameSecond } from "./nameSecond";
import { openForLift } from "./openForLift";
import { overlapInTime } from "./overlapInTime";
import { placeFinding } from "./placeFinding";
import { readPose } from "./readPose";
import { sharesUnknown } from "./sharesUnknown";
import { solveSecond } from "./solveSecond";
import { stagingFinding } from "./stagingFinding";
import { wishLifts } from "./wishLifts";

/**
 * Lift what leaves a contact, and what comes to one, by the clearance that the relation states there.
 *
 * The answer is a list of differences from the movement, as its corrections are: 0 with rate 0 at the
 * contacts, and with rate 0 also at the second at which the height is wanted. So the way itself stays
 * what it is, whether a base states it or nothing does. Where it is high enough already nothing is
 * added.
 *
 * Everything else that holds at such a second goes on holding, because the pose there is solved with
 * it. What no pose reaches is told with the metres that are missing, and the nearest pose is played.
 *
 * @param movement The movement through the targets of the step.
 * @param step Number of the step.
 */
export function liftOverEdges(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "runs">,
  step: number,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const { passes, staging, schedule: { seconds } } = timed;
  const { pieces } = movement;
  const lifts: ReturnType<typeof findEdgeLifts> = findEdgeLifts(
    timed,
    movement,
    step,
  );
  const findings: IPasses.IFinding[] = [...findingsOf(lifts)];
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
    for (
      const second of
      [...new Set([...inner, ...(own.some(({ lasts }) => lasts) ? [end] : [])])].sort(
        (a, b) => a - b,
      )
    ) {
      const knot: IAutoMovieStagingResult<ISolvedKnot> = solve(own, second);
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
      },
      pieces,
      knots,
    );
    findings.push(...joined.findings);
    departures.push(...joined.corrections);
  }
  return answerWith(departures, findings);

  /** Lifts that share an unknown while both act, with everything that any of them moves. */
  function groupLifts(all: readonly IEdgeLift[]): readonly IGroup[] {
    let groups: readonly IGroup[] = [];
    for (const lift of all) {
      const { moved } = openForLift(timed, pieces, lift.statement, lift.second);
      const alone: IGroup = {
        lifts: [lift],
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
          unknowns: unite(near.flatMap((group) => group.unknowns)),
        },
      ];
    }
    return groups;
  }

  /** Solve one second near the movement, with the height that each lift has there. */
  function solve(
    own: readonly IEdgeLift[],
    second: number,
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
    const acting: readonly IEdgeLift[] = own.filter(
      (_, index) => asked[index] !== -1,
    );
    const open: readonly IAutoMovieResolvedPart.IUnknown[] = unite(
      acting.flatMap(
        ({ statement }) => openForLift(timed, pieces, statement, second).open,
      ),
    );
    if (open.length === 0)
      return { success: true, value: { second, pose: near.value, asked: [], parts: [], unsteady: [] } };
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
    // The difference comes to rest here, so the pose goes on as the movement below it does.
    const bodies: readonly IAutoMovieResolvedPose.IBody[] = knot.pose.bodies.map(
      (one): IAutoMovieResolvedPose.IBody => {
        const below: IAutoMovieResolvedPose.IBody | undefined = near.value.bodies.find(
          ({ body }) => body === one.body,
        );
        return below === undefined
          ? one
          : { ...one, velocity: below.velocity, rates: below.rates };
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

/** Lifts that move the same joints at the same time, so that they are found together. */
interface IGroup {
  readonly lifts: readonly IEdgeLift[];
  readonly interval: IAutoMovieMotionInterval;
  readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
}

/** One entry for each body with everything that any entry names, by number of the body. */
function unite(
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
): readonly IAutoMovieResolvedPart.IUnknown[] {
  return [...new Set(unknowns.map(({ body }) => body))]
    .sort((a, b) => a - b)
    .map((body): IAutoMovieResolvedPart.IUnknown => {
      const own: readonly IAutoMovieResolvedPart.IUnknown[] = unknowns.filter((
        one,
      ) => one.body === body);
      return {
        body,
        root: own.some(({ root }) => root),
        coordinates: Int32Array.from(new Set(own.flatMap(({ coordinates }) => [...coordinates]))).sort(),
      };
    });
}
