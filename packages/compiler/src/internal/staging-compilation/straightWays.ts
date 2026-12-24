import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IApproachPlan } from "./IApproachPlan";
import type { IMovement } from "./IMovement";
import type { IPassedPose } from "./IPassedPose";
import type { IPosedTarget } from "./IPosedTarget";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { IStraightRun } from "./IStraightRun";
import type { ITimed } from "./ITimed";
import { OPEN_DIRECTIONS } from "./OPEN_DIRECTIONS";
import { askFrames } from "./askFrames";
import { directionsBetween } from "./directionsBetween";
import { findingsOf } from "./findingsOf";
import { nameSecond } from "./nameSecond";
import { placeFinding } from "./placeFinding";
import { readPose } from "./readPose";
import { seeFrame } from "./seeFrame";
import { solveSecond } from "./solveSecond";
import { stagingFinding } from "./stagingFinding";
import { straightLine } from "./straightLine";

/**
 * Draw every way whose approach asks for a straighter one in space to its line.
 *
 * A way passes more poses the farther it leaves the line between them. The first gap is the whole
 * way. A gap in which the way misses the line by more than what both its ends miss gets a pose at its
 * middle, until no gap does so by more than the tolerance of distance. All gaps of a round are posed
 * together, and then the ways are laid once.
 *
 * All that holds at a second goes on holding there. Behind every wish the frame keeps the attitude that
 * it has on the way without this. A way that is straight already gets no pose. What no pose or no cut
 * draws nearer is told, with the greatest distance from the line and its second.
 *
 * @param movement The movement with the ways to all targets as they are without this.
 * @param targets In order of time.
 * @param lay Lays all ways through the passed poses, which are in order of time, and gives the movement.
 */
export function straightWays(
  timed: ITimed,
  movement: IMovement,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
  lay: (passed: readonly IPassedPose[]) => IAutoMovieStagingResult<IMovement>,
): IAutoMovieStagingResult<IMovement> {
  const { passes, staging } = timed;
  const { tolerance } = staging.staging;
  const { add, length, scale, subtract } = AutoMovieGeometryVector3;
  let drawn: IMovement = movement;
  let passed: readonly IPassedPose[] = [];
  let ways: readonly IDrawn[] = runsOf(timed, targets, plans).flatMap(
    (run): readonly IDrawn[] => {
      const { second } = targets[run.target]!;
      const line: ReturnType<typeof straightLine> = straightLine(
        timed,
        movement.pieces,
        run,
        second,
      );
      if (!line.success) {
        tell(run, line);
        return [];
      }
      return [
        {
          run,
          ...line.value,
          gaps: [{ start: line.value.start, end: second, missed: Infinity }],
        },
      ];
    },
  );

  for (;;) {
    const posed: IPassedPose[] = [];
    ways =
      ways.map((way): IDrawn => ({ ...way, gaps: way.gaps.flatMap((gap) => cutGap(way, gap, posed)) }));
    if (posed.length === 0) break;
    passed = [...passed, ...posed].sort((a, b) => a.second - b.second);
    const laid: IAutoMovieStagingResult<IMovement> = lay(passed);
    if (!laid.success) return laid;
    drawn = laid.value;
  }
  ways.forEach(tellBeside);
  return { success: true, value: drawn };

  function tell(
    { statement }: IStraightRun,
    found: IAutoMovieStagingResult<unknown, unknown>,
  ): void {
    findingsOf(found).forEach((finding) =>
      passes.tell(placeFinding(staging, statement, finding)),
    );
  }

  /** Cut a gap at a new pose, or leave it as it is. */
  function cutGap(
    way: IDrawn,
    gap: IGap,
    posed: IPassedPose[],
  ): readonly IGap[] {
    const { start, end } = gap;
    if (!(end - start > 2 * tolerance.time) || gap.missed === 0) return [gap];
    const missed: number = missedIn(way, gap);
    if (!(missed > tolerance.distance && missed < gap.missed)) return [gap];
    const middle: number = (start + end) / 2;
    const pose: IAutoMovieResolvedPose | null = poseAt(way, middle);
    if (pose === null) return [{ ...gap, missed: 0 }];
    posed.push({
      target: way.run.target,
      statement: way.run.statement,
      second: middle,
      pose,
    });
    return [
      { start, end: middle, missed },
      { start: middle, end, missed },
    ];
  }

  /** The farthest that the way is from where it is wanted in a gap, less what both ends of the gap miss. */
  function missedIn(way: IDrawn, { start, end }: IGap): number {
    const from: IAutoMovieVector3 | null = missAt(way, start);
    const to: IAutoMovieVector3 | null = missAt(way, end);
    if (from === null || to === null) return 0;
    return Math.max(...secondsIn({ start, end }).map((second, index, all) => {
      const miss: IAutoMovieVector3 | null = missAt(way, second);
      const part: number = (index + 1) / (all.length + 1);
      return miss === null ? 0 : length(subtract(miss, add(scale(from, 1 - part), scale(to, part))));
    }));
  }

  /** From where the frame is wanted to where the way has it, or `null` where nobody can tell. */
  function missAt(
    { run, start, at }: IDrawn,
    second: number,
  ): IAutoMovieVector3 | null {
    const wanted: ReturnType<typeof at> = at(second);
    // At its first second a body has a movement on the right side alone.
    const seen: ReturnType<typeof seeFrame> = seeFrame(
      timed,
      drawn.pieces,
      run.statement,
      second,
      second <= start ? "right" : "left",
    );
    return wanted.success && seen.success
      ? subtract(seen.value.place, wanted.value.place)
      : null;
  }

  function poseAt(
    { run, at }: IDrawn,
    second: number,
  ): IAutoMovieResolvedPose | null {
    const { statement, target, movers } = run;
    const { rank, frames: [within, frame] } = staging.statements[statement]!;
    const wanted: ReturnType<typeof at> = at(second);
    if (!wanted.success) {
      tell(run, wanted);
      return null;
    }
    const { place, attitude } = wanted.value;
    const [, , , turnX, turnY, turnZ] = directionsBetween(
      { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      { position: place, rotation: attitude },
    );
    const held = (
      value: number,
    ): { readonly type: "held"; readonly value: number } => ({
      type: "held",
      value,
    });
    const part: string = `straight/${target}/${statement}`;
    const asked: number = staging.statements.length;
    const wished: IAutoMovieStagingResult<ITimed> = askFrames(
      timed,
      second,
      [
        {
          statement,
          in: within!,
          frame: frame!,
          hold: {
            ...OPEN_DIRECTIONS,
            x: held(place.x),
            y: held(place.y),
            z: held(place.z),
          },
          rank,
        },
        {
          statement,
          in: within!,
          frame: frame!,
          hold: {
            ...OPEN_DIRECTIONS,
            turnX: held(turnX!),
            turnY: held(turnY!),
            turnZ: held(turnZ!),
          },
          rank: null,
        },
      ],
      part,
    );
    if (!wished.success) {
      tell(run, wished);
      return null;
    }
    const near: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces: drawn.pieces,
      bodies: staging.bodies.keys(),
      second,
      side: "left",
    });
    if (!near.success) {
      tell(run, near);
      return null;
    }
    const solved: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(
      wished.value,
      {
        unit: `${staging.staging.id}/${nameSecond(timed, second)}/${part}`,
        second,
        pieces: drawn.pieces,
        open: openAt(movers, second),
        stated: () => true,
        solved: targets.map(({ knot }) => knot),
        needed: [asked],
        near: near.value,
      },
    );
    if (solved.success) return solved.value.pose;
    tell(run, solved);
    return null;
  }

  /** Tell the greatest distance from the line that is left. */
  function tellBeside({ run, at, gaps }: IDrawn): void {
    const { statement, straight } = run;
    let [most, worst]: [number, number] = [0, gaps[0]!.start];
    for (const second of gaps.flatMap((gap) => [...secondsIn(gap), gap.end])) {
      const wanted: ReturnType<typeof at> = at(second);
      if (!wanted.success) return tell(run, wanted);
      const seen: ReturnType<typeof seeFrame> = seeFrame(
        timed,
        drawn.pieces,
        statement,
        second,
        "left",
      );
      if (!seen.success) return tell(run, seen);
      const beside: number = wanted.value.beside(seen.value.place);
      if (beside > most) [most, worst] = [beside, second];
    }
    if (most <= tolerance.distance) return;
    passes.tell(placeFinding(staging, statement, stagingFinding({
      kind: "missed",
      segments: [...(staging.statements[statement]!.statement.type === "relation" ? ["begin"] : []), "approach", "straight"],
      value: most,
      expected: `A share of ${straight} of the straight line, within ${tolerance.distance} m`,
      reason: `The frame is up to ${Number(most.toPrecision(6))} m beside it, at ${Number(worst.toPrecision(6))} s. What may move for the wish does not lead it closer there with the speeds that it has at both ends of the way.`,
      fix: "Ask for a smaller share, let more joints move for the wish, or pass the ends of the way along the line.",
    })), worst);
  }
}

/** A time between two neighbouring poses of a way. */
interface IGap {
  readonly start: number;
  readonly end: number;

  /**
   * What the gap from which it was cut has missed between its ends. Where a cut does not lessen that,
   * another one does not either.
   */
  readonly missed: number;
}

/** A way that is being drawn. */
interface IDrawn {
  readonly run: IStraightRun;

  /** The second from which on the frame is led to the target. */
  readonly start: number;
  readonly at: Extract<ReturnType<typeof straightLine>, { readonly success: true }>["value"]["at"];
  readonly gaps: readonly IGap[];
}

/** Seconds inside a gap at which a way is compared with its line. Three tell a bow to one side and one to both. */
function secondsIn(
  { start, end }: Pick<IGap, "start" | "end">,
): readonly number[] {
  return [1, 2, 3].map((quarter) => start + (quarter * (end - start)) / 4);
}

/** What goes to each target together, for the approaches that ask for a straighter way. */
function runsOf(
  { staging }: ITimed,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
): readonly IStraightRun[] {
  const runs: Map<string, IStraightRun> = new Map();
  // The time of a root counts for all that goes with it.
  for (
    const { body, freedom, start, meets, paced } of
    [...plans].sort((a, b) => Number(b.freedom === "root") - Number(a.freedom === "root"))
  )
    for (const [index, { target, statement, time }] of meets.entries()) {
      const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
      const straight: number = straightOf(resolved);
      if (paced !== null || straight === 0 || resolved.frames.length < 2)
        continue;
      const key: string = `${target}/${statement}`;
      const run: IStraightRun = runs.get(key) ??
        { target, statement, straight, time, movers: [] };
      const before: number = index === 0
        ? start
        : targets[meets[index - 1]!.target]!.second;
      runs.set(key, {
        ...run,
        movers: [
          ...run.movers,
          { body, freedom, start: Math.max(before, time.begin) },
        ],
      });
    }
  return [...runs.values()].sort(
    (a, b) => a.target - b.target || a.statement - b.statement,
  );
}

/** What moves for the target already at a second between both ends of its way. */
function openAt(
  movers: readonly IStraightRun.IMover[],
  second: number,
): readonly IAutoMovieResolvedPart.IUnknown[] {
  const moving: readonly IStraightRun.IMover[] = movers.filter(
    ({ start }) => start < second,
  );
  return [...new Set(moving.map(({ body }) => body))].sort((a, b) => a - b).map(
    (body): IAutoMovieResolvedPart.IUnknown => {
      const freedoms: readonly IStraightRun.IMover["freedom"][] = moving.filter((
        one,
      ) => one.body === body).map(
        ({ freedom }) => freedom,
      );
      return {
        body,
        root: freedoms.includes("root"),
        coordinates: Int32Array.from(freedoms.filter((one) => one !== "root")).sort(),
      };
    },
  );
}

/** The share of the straight line that the approach of a statement asks for. */
function straightOf({ statement }: IAutoMovieResolvedStatement): number {
  if (statement.type === "goal") return statement.approach?.straight ?? 0;
  return statement.type === "relation"
    ? (statement.begin?.approach?.straight ?? 0)
    : 0;
}
