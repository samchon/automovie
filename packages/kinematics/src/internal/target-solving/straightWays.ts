import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { readPose } from "../frame-moving/readPose";
import { seeFrame } from "../frame-moving/seeFrame";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { nameSecond } from "../staging-opening/nameSecond";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPassedPose } from "./IPassedPose";
import type { IPosedTarget } from "./IPosedTarget";
import type { IStraightRun } from "./IStraightRun";
import { OPEN_DIRECTIONS } from "./OPEN_DIRECTIONS";
import { askFrames } from "./askFrames";
import { solveSecond } from "./solveSecond";
import { straightLine } from "./straightLine";

/**
 * Draw every way whose approach asks for a straighter one in space to its line.
 *
 * The way without this shows once how far it leaves the line. It is then posed at even times,
 * and all ways are laid once through these poses. A smooth way through poses misses the way that it
 * stands for by the fourth power of the time between two of them, so the fourth root of how many
 * tolerances it leaves the line by tells into how many parts it is cut. A way that is straight
 * already gets no pose.
 *
 * All that holds at a second goes on holding there. Behind every wish the frame keeps the attitude that
 * it has on the way without this. What is left beside the line is told, with the greatest distance from
 * it and its second.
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
  const passed: IPassedPose[] = [];
  const ways: readonly IDrawn[] = runsOf(timed, targets, plans).flatMap(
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
      const { start, at } = line.value;
      const parts: number = partsOf(run, line.value, second);
      const inner: readonly number[] = evenly(start, second, parts);
      for (const one of inner) {
        const pose: IAutoMovieResolvedPose | null = poseAt(run, at, one);
        if (pose !== null)
          passed.push({ target: run.target, statement: run.statement, second: one, pose });
      }
      return [{ run, at, seconds: [...evenly(start, second, 4 * parts), second] }];
    },
  );
  let drawn: IMovement = movement;
  if (passed.length > 0) {
    const laid: IAutoMovieStagingResult<IMovement> = lay(passed.sort((a, b) => a.second - b.second));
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

  /** Into how many parts a way is cut, one where it keeps its line already. */
  function partsOf(
    { statement }: IStraightRun,
    { start, at }: Pick<IStraightLine, "start" | "at">,
    end: number,
  ): number {
    const missed: number = Math.max(...evenly(start, end, SEEN).map((second) => {
      const wanted: ReturnType<typeof at> = at(second);
      const seen: ReturnType<typeof seeFrame> = seeFrame(timed, movement.pieces, statement, second, "left");
      return wanted.success && seen.success
        ? AutoMovieGeometryVector3.distance(seen.value.place, wanted.value.place)
        : 0;
    }));
    if (missed <= tolerance.distance) return 1;
    return Math.max(1, Math.min(
      Math.floor((end - start) / (2 * tolerance.time)),
      Math.max(2, Math.ceil(AutoMovieGeometryMath.pow(missed / tolerance.distance, 1 / 4))),
    ));
  }

  function poseAt(
    run: IStraightRun,
    at: IStraightLine["at"],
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
      pieces: movement.pieces,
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
        pieces: movement.pieces,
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
  function tellBeside({ run, at, seconds }: IDrawn): void {
    const { statement, straight } = run;
    let [most, worst]: [number, number] = [0, seconds[0]!];
    for (const second of seconds) {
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

type IStraightLine = Extract<ReturnType<typeof straightLine>, { readonly success: true }>["value"];

/** A way that is drawn to its line. */
interface IDrawn {
  readonly run: IStraightRun;
  readonly at: IStraightLine["at"];

  /** Seconds at which it is compared with its line. */
  readonly seconds: readonly number[];
}

/**
 * Parts of a way between which it is first compared with its line. ASSUMED: between two poses a way bows out to
 * one side or swings once to both, and eight parts meet either bow near its greatest distance.
 */
const SEEN: number = 8;

/** The seconds that cut a time into equal parts. */
function evenly(start: number, end: number, parts: number): readonly number[] {
  return Array.from({ length: parts - 1 }, (_, index) => start + ((index + 1) * (end - start)) / parts);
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
