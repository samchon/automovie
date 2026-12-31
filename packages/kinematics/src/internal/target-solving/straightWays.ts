import {
  AutoMovieGeometryVector3,
  AutoMovieGeometryCubicPieceOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { frameCuts } from "../frame-moving/frameCuts";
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
import { prepareFrameQuestions } from "./prepareFrameQuestions";
import { preparePeakShapes } from "./preparePeakShapes";
import { solveSecond } from "./solveSecond";
import { straightLine } from "./straightLine";

/**
 * Draw every way whose approach asks for a straighter one in space to its line.
 *
 * The original way shows how far it leaves the line. Pose it at even times and, where an
 * excursion requires it, at its own knots and turns. Lay all ways once through these
 * poses. A passed pose fixes the place but does
 * not prescribe the tangent of the line. Estimate the bow between poses by the chord
 * error, proportional to the square of the time between them. A straight way needs no pose.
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
  shapeOf: ReturnType<typeof preparePeakShapes> = preparePeakShapes(timed.passes),
  participants?: Int32Array,
): IAutoMovieStagingResult<IMovement> {
  const { passes, staging } = timed;
  const { tolerance } = staging.staging;
  const passed: IPassedPose[] = [];
  const runs = runsOf(timed, targets, plans);
  if (runs.length === 0) return { success: true, value: movement };
  const ask = prepareFrameQuestions(timed);
  const knots = targets.map(({ knot }) => knot);
  const ways: readonly IDrawn[] = runs.flatMap(
    (run): readonly IDrawn[] => {
      const { second } = targets[run.target]!;
      if (!run.movers.some(({ start }) => start < second)) return [];
      const line: ReturnType<typeof straightLine> = straightLine(
        timed,
        movement.pieces,
        run,
        second,
        shapeOf(run.time.peak),
      );
      if (!line.success) {
        tell(run, line);
        return [];
      }
      const { start, at, transverse } = line.value;
      if (start >= second) return [];
      const cuts = new Set<number>();
      for (const side of run.beside)
        if (start < side && side < second) cuts.add(side);
      frameCuts(staging, movement.pieces, staging.statements[run.statement]!.frames, start, second, cuts, true);
      cuts.add(start);
      cuts.add(second);
      if (!cutBows(run, transverse, cuts, movement)) return [];
      const initial = partsOf(run, line.value, second, cuts);
      if (initial === null) return [];
      const { parts, includeCuts } = initial;
      const open = openDuring(run.movers);
      // Keep both ends of every declared change. A nearby extremum or
      // uniform probe may share a pose with a declaration, never replace it.
      const required = includeCuts
        ? [...run.beside].filter((at) => start < at && at < second).sort((a, b) => a - b)
        : [];
      let next = 0;
      let previous = start;
      for (
        const one of
        between(start, second, parts, includeCuts ? cuts : new Set())
      ) {
        if (one === required[next]) ++next;
        else if (one - previous < tolerance.time || (required[next] ?? second) - one < tolerance.time)
          continue;
        const pose: IAutoMovieResolvedPose | null = poseAt(run, at, one, open(one));
        if (pose !== null)
          passed.push({ target: run.target, statement: run.statement, second: one, pose });
        previous = one;
      }
      return [{ run, at, transverse, start, end: second, parts, cuts }];
    },
  );
  let drawn: IMovement = movement;
  if (passed.length > 0) {
    const laid: IAutoMovieStagingResult<IMovement> = lay(
      passed.sort((a, b) => a.second - b.second),
    );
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
    run: IStraightRun,
    { start, at }: Pick<IStraightLine, "start" | "at">,
    end: number,
    cuts: ReadonlySet<number>,
  ): { parts: number; includeCuts: boolean } | null {
    let missed = 0;
    let includeCuts = false;
    for (const second of between(start, end, SEEN, cuts)) {
      const wanted: ReturnType<typeof at> = at(second);
      if (!wanted.success) {
        tell(run, wanted);
        return null;
      }
      const away = AutoMovieGeometryVector3.distance(
        wanted.value.original,
        wanted.value.place,
      );
      if (away > tolerance.distance && cuts.has(second)) includeCuts = true;
      missed = Math.max(missed, away);
    }
    if (missed <= tolerance.distance) return { parts: 1, includeCuts: false };
    const parts = Math.max(
      1,
      Math.min(
        Math.floor((end - start) / (2 * tolerance.time)),
        Math.max(2, Math.ceil(Math.sqrt(missed / tolerance.distance))),
      ),
    );
    // A materialized passage needs a pose per interior second. The
    // four comparisons per part must also have distinct representable times.
    if (4 * parts >= 0x100000000 || start + (end -
      start) / (4 *
      parts) === start ||
      end - (end - start) / (4 * parts) === end) {
      const { statement } = run;
      passes.tell(
        placeFinding(
          staging,
          statement,
          stagingFinding({
            kind: "undecided",
            segments: [
              ...(staging.statements[statement]!.statement.type === "relation" ? ["begin"] : []),
              "approach",
              "straight",
            ],
            value: [start, end],
            expected: "Distinct intermediate times for the requested straight line",
            reason: "The required passage or its checks cannot be represented at this precision.",
            fix: "Split the way into shorter approaches with explicit targets.",
          }),
        ),
        start,
      );
      return null;
    }
    return { parts, includeCuts };
  }

  function poseAt(
    run: IStraightRun,
    at: IStraightLine["at"],
    second: number,
    open: readonly IAutoMovieResolvedPart.IUnknown[],
  ): IAutoMovieResolvedPose | null {
    const { statement, target } = run;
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
    const wished: ITimed = ask(second, [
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
    ]);
    const near: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces: movement.pieces,
      bodies: participants ?? staging.bodies.keys(),
      second,
      side: "left",
    });
    if (!near.success) {
      tell(run, near);
      return null;
    }
    const solved: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(wished, {
      participants,
      unit: `${staging.staging.id}/${nameSecond(timed, second)}/${part}`,
      second,
      pieces: movement.pieces,
      open,
      stated: () => true,
      solved: knots,
      needed: [asked],
      near: near.value,
    });
    if (solved.success) return solved.value.pose;
    tell(run, solved);
    return null;
  }

  /**
   * Two monotone slides can compose to a transverse turn between knots.
   * Interpolate the relative displacement with its two one-sided velocities.
   * This gives the component extrema exactly for translated cubic pieces.
   * For a turning frame these times are candidates, measured on the frame itself.
   */
  function cutBows(
    run: IStraightRun,
    transverse: IStraightLine["transverse"],
    cuts: Set<number>,
    target: IMovement,
  ): boolean {
    const { subtract, addScaled } = AutoMovieGeometryVector3;
    const read = (second: number, side: "left" | "right") => {
      const source = seeFrame(
        timed,
        movement.pieces,
        run.statement,
        second,
        side,
      );
      if (!source.success) return tell(run, source);
      const seen = target === movement
        ? source
        : seeFrame(timed, target.pieces, run.statement, second, side);
      if (!seen.success) return tell(run, seen);
      const delta = (key: "place" | "rate"): IAutoMovieVector3 =>
        transverse(
          addScaled(seen.value[key], source.value[key], run.straight - 1),
        );
      return { place: delta("place"), rate: delta("rate") };
    };
    const times = [...cuts].sort((a, b) => a - b);
    for (let i = 1; i < times.length; ++i) {
      const from = times[i - 1]!;
      const to = times[i]!;
      const first = read(from, "right");
      if (!first) return false;
      const last = read(to, "left");
      if (!last) return false;
      const gap = to - from;
      const way = subtract(last.place, first.place);
      for (const axis of ["x", "y", "z"] as const) {
        const a = first.rate[axis] * gap;
        const b = last.rate[axis] * gap;
        const d = way[axis];
        if (a === d && b === d) continue;
        const polynomial = Float64Array.of(
          0,
          a,
          3 * d - 2 * a - b,
          a + b - 2 * d,
        );
        for (const u of AutoMovieGeometryCubicPieceOperations.cubicTurns(polynomial, 0, 0, 1)) {
          const second = from + gap * u;
          if (from < second && second < to) cuts.add(second);
        }
      }
    }
    return true;
  }

  /** Tell the greatest distance from the line that is left. */
  function tellBeside(
    { run, at, transverse, start, end, parts, cuts }: IDrawn,
  ): void {
    const { statement, straight } = run;
    if (drawn !== movement) {
      frameCuts(
        staging,
        drawn.pieces,
        staging.statements[statement]!.frames,
        start,
        end,
        cuts,
        true,
      );
      if (!cutBows(run, transverse, cuts, drawn)) return;
    }
    let [most, worst]: [number, number] = [0, start];
    for (const second of between(start, end, 4 * parts, cuts, true)) {
      const wanted: ReturnType<typeof at> = at(second);
      if (!wanted.success) return tell(run, wanted);
      let place = wanted.value.original;
      if (drawn !== movement) {
        const seen = seeFrame(timed, drawn.pieces, statement, second, "left");
        if (!seen.success) return tell(run, seen);
        place = seen.value.place;
      }
      const beside: number = wanted.value.beside(place);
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
  readonly transverse: IStraightLine["transverse"];
  readonly at: IStraightLine["at"];

  readonly start: number;
  readonly end: number;
  readonly parts: number;
  readonly cuts: Set<number>;
}

/** The original chord probes, augmented with the actual piece boundaries and turns. */
const SEEN: number = 8;

/** Merge the regular probes with the actual events in order without allocating a grid. */
function* between(
  start: number,
  end: number,
  parts: number,
  cuts: ReadonlySet<number>,
  includeEnd = false,
): Iterable<number> {
  const sorted = [...cuts].filter((one) => start < one && one < end).sort(
    (a, b) => a - b,
  );
  let index = 0;
  for (let k = 1; k < parts; ++k) {
    const second = start + (k * (end - start)) / parts;
    while (index < sorted.length && sorted[index]! < second)
      yield sorted[index++]!;
    if (sorted[index] === second) ++index;
    if (start < second && second < end) yield second;
  }
  while (index < sorted.length) yield sorted[index++]!;
  if (includeEnd) yield end;
}

interface IRun extends IStraightRun {
  readonly movers: IStraightRun.IMover[];
  readonly beside: Set<number>;
}

/** What goes to each target together, for the approaches that ask for a straighter way. */
function runsOf(
  { staging }: ITimed,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
): readonly IRun[] {
  const runs: Map<string, IRun> = new Map();
  // The time of a root counts for all that goes with it.
  for (
    const { body, freedom, start, meets, paced } of
    [...plans].sort((a, b) => Number(b.freedom === "root") - Number(a.freedom === "root"))
  )
    for (const [index, { target, statement, time, beside }] of meets.entries()) {
      const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
      const straight: number = straightOf(resolved);
      if (paced !== null || straight === 0 || resolved.frames.length < 2)
        continue;
      const key: string = `${target}/${statement}`;
      let run = runs.get(key);
      if (!run) {
        run =
          { target, statement, straight, time, movers: [], beside: new Set() };
        runs.set(key, run);
      }
      for (const one of beside) {
        run.beside.add(one.begin);
        run.beside.add(one.end);
      }
      const before: number = index === 0
        ? start
        : targets[meets[index - 1]!.target]!.second;
      run.movers.push({ body, freedom, start: Math.max(before, time.begin) });
    }
  return [...runs.values()].sort(
    (a, b) => a.target - b.target || a.statement - b.statement,
  );
}

/** Read in increasing time. Only a newly open freedom changes the answer. */
function openDuring(movers: readonly IStraightRun.IMover[]) {
  const order = [...movers].sort((a, b) => a.start - b.start);
  const moving = new Map<number, { root: boolean; coordinates: number[] }>();
  let next = 0;
  let open: readonly IAutoMovieResolvedPart.IUnknown[] = [];
  return (second: number): readonly IAutoMovieResolvedPart.IUnknown[] => {
    const first = next;
    while (next < order.length && order[next]!.start < second) {
      const { body, freedom } = order[next++]!;
      let part = moving.get(body);
      if (!part) {
        part = { root: false, coordinates: [] };
        moving.set(body, part);
      }
      if (freedom === "root") part.root = true;
      else part.coordinates.push(freedom);
    }
    if (first !== next) open = Array.from(moving, ([body, part]) => ({
      body, root: part.root, coordinates: Int32Array.from(part.coordinates).sort(),
    })).sort((a, b) => a.body - b.body);
    return open;
  };
}

/** The share of the straight line that the approach of a statement asks for. */
function straightOf({ statement }: IAutoMovieResolvedStatement): number {
  if (statement.type === "goal") return statement.approach?.straight ?? 0;
  return statement.type === "relation"
    ? (statement.begin?.approach?.straight ?? 0)
    : 0;
}
