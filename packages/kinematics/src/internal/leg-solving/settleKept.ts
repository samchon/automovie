import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieDirections,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { findingsOf } from "../finding-placing/findingsOf";
import { locateStatement } from "../finding-placing/locateStatement";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { keptFrames } from "../frame-moving/keptFrames";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import { relationsRead } from "../frame-moving/relationsRead";
import type { IStated } from "../joint-keeping/IStated";
import { openTied } from "../joint-keeping/openTied";
import { statedBy } from "../joint-keeping/statedBy";
import { statedUntil } from "../joint-keeping/statedUntil";
import { basesAt } from "../root-carrying/basesAt";
import { rootGiver } from "../root-carrying/rootGiver";
import { rootSections } from "../root-carrying/rootSections";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { nameSecond } from "../staging-opening/nameSecond";
import { nearTarget } from "../target-solving/nearTarget";
import { solveSecond } from "../target-solving/solveSecond";
import type { IMovement } from "./IMovement";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { orderKept } from "./orderKept";

/**
 * Put a number in place of every value that a statement keeps from a later moment.
 *
 * The movement up to that moment is worked out first and would find nothing there. So the pose of
 * the moment is solved alone, near the movement as it is laid, with the statements that decide the
 * value and the values that these need themselves. What is kept from a moment that comes no later than
 * the statement is read from the movement when it is finished until then, and stays as it is.
 *
 * A moment that never comes gives no value. Then the one at the begin of the statement counts, and a
 * finding says so.
 *
 * A value that cannot be found is told at its statement and stays open, and all others are found.
 *
 * The answer is for solves alone. The report compares the movement with what was declared.
 *
 * @param pieces The movement, with what was finished before `begin`.
 * @param begin The second before which everything is finished, negative infinity for none.
 */
export function settleKept(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  begin: number,
): ITimed {
  const { passes, staging, reads, schedule } = timed;
  const { seconds } = schedule;
  const tellFor = (
    statement: number,
    errors: readonly IPasses.IFinding[],
  ): void =>
    errors.forEach((finding) =>
      passes.tell(placeFinding(staging, statement, finding)),
    );
  const startOf = (statement: number): number => {
    const { from } = staging.statements[statement]!;
    return from === -1 ? Infinity : seconds[from]!;
  };
  const isSolved = ({ statement }: IAutoMovieResolvedStatement): boolean =>
    statement.type === "goal" ||
      statement.type === "relation" ||
      statement.type === "path" ||
      statement.type === "keys";
  /** The values of a statement that no finished movement will hold when the statement needs them. */
  const open: ReadonlyMap<number, readonly Value[]> = new Map(
    staging.statements.flatMap(
      (resolved, number): readonly (readonly [number, readonly Value[]])[] => {
        const start: number = startOf(number);
        if (!isSolved(resolved) || start === Infinity) return [];
        const values: readonly Value[] = reads.statements[number]!.values.filter(
          ({ moment }) => seconds[moment]! > start && seconds[moment]! > begin,
        );
        return values.length === 0 ? [] : [[number, values]];
      },
    ),
  );
  if (open.size === 0) return timed;

  const solved: ISolvedKnot[] = [];
  const solvedBySecond: Map<number, ISolvedKnot> = new Map();
  const poseAt = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> => {
    const known: ISolvedKnot | undefined = solvedBySecond.get(second);
    if (known !== undefined) return { success: true, value: known.pose };
    return readPose({
      passes,
      staging,
      pieces,
      bodies: staging.bodies.keys(),
      second,
      side: second === seconds[0] ? "right" : side,
    });
  };

  // A moment that never comes has no place in the order, so its values are read first.
  const never: Map<number, IFound> = new Map();
  for (const [statement, values] of open) {
    const missing: readonly Value[] = values.filter(({ moment }) =>
      seconds[moment] === Infinity,
    );
    if (missing.length === 0) continue;
    const start: number = startOf(statement);
    const settled: Float64Array = seconds.map((second) => (second < Infinity
      ? second
      : start));
    const found: IAutoMovieStagingResult<IFound> = measure(
      statement,
      missing,
      settled,
    );
    if (!found.success) {
      tellFor(statement, found.errors);
      continue;
    }
    never.set(statement, found.value);
    passes.tell(stagingFinding({
      kind: "undecided",
      severity: "warning",
      segments: locateStatement(staging.staging.statements, staging.statements[statement]!.address),
      value: null,
      expected: "A moment that comes, for every value that is kept from it",
      reason: `Something is kept from a moment that does not come. The value at the begin of the statement, ${start} s, counts in its place.`,
      fix: "Keep the value from a moment that comes, or let the event happen.",
    }), start);
  }
  const known: ITimed = withValues(timed, never);

  const order: ReturnType<typeof orderKept> = orderKept(known);
  findingsOf(order).forEach((finding) => passes.tell(finding));
  const steps: ReturnType<typeof orderKept>["value"] = order.value;
  const needed: Set<number> = new Set();
  const neededStatements: Set<number> = new Set();
  // Each step stands behind those that it needs, so one way back finds them all.
  for (let index: number = steps.length - 1; index >= 0; --index) {
    const step = steps[index]!;
    const isOpen: boolean = step.for.some(({ statement, value }) =>
      isLater(statement, known.reads.statements[statement]!.values[value]!),
    );
    const isRead: boolean = !isOpen && step.for.some(({ statement }) =>
      neededStatements.has(statement),
    );
    if (isOpen || isRead) {
      needed.add(index);
      for (const statement of step.statements) neededStatements.add(statement);
    }
  }
  const statementsBySecond: Map<number, number[]> = new Map();
  for (const [index, step] of steps.entries()) {
    if (!needed.has(index)) continue;
    const second: number = seconds[step.moment]!;
    let list: number[] | undefined = statementsBySecond.get(second);
    if (list === undefined) {
      list = [];
      statementsBySecond.set(second, list);
    }
    for (const statement of step.statements) list.push(statement);
  }
  const laid: Map<number, IFound> = new Map(never);
  for (const [index, step] of steps.entries()) {
    if (!needed.has(index)) continue;
    const second: number = seconds[step.moment]!;
    if (second > begin && !solvedBySecond.has(second)) {
      const knot: IAutoMovieStagingResult<ISolvedKnot> = solve(
        second,
        statementsBySecond.get(second) ?? [],
      );
      if (!knot.success) {
        tellFor(step.for[0]!.statement, knot.errors);
        continue;
      }
      solved.push(knot.value);
      solvedBySecond.set(second, knot.value);
    }
    for (const { statement, value } of step.for) {
      const own: Value = known.reads.statements[statement]!.values[value]!;
      if (!isLater(statement, own)) continue;
      const found: IAutoMovieStagingResult<IFound> = measure(
        statement,
        [own],
        seconds,
      );
      if (!found.success) {
        tellFor(statement, found.errors);
        continue;
      }
      const before: IFound | undefined = laid.get(statement);
      laid.set(
        statement,
        before === undefined
          ? found.value
          : {
              frames: [...before.frames, ...found.value.frames],
              directions: { ...before.directions, ...found.value.directions },
              values: new Set([...before.values, ...found.value.values]),
            },
      );
    }
  }
  return withValues(timed, laid);

  function isLater(statement: number, { moment }: Value): boolean {
    return isSolved(staging.statements[statement]!) &&
      seconds[moment]! > startOf(statement) &&
      seconds[moment]! > begin;
  }

  /** Solve the pose of one second for the statements that decide a value there. */
  function solve(
    second: number,
    statements: readonly number[],
  ): IAutoMovieStagingResult<ISolvedKnot> {
    // What stands against these statements is told when their own step is solved.
    const silent: ITimed = {
      ...known,
      passes: { ...passes, tell: () => undefined },
    };
    const stated: IStated = statedBy(
      staging,
      basesAt(staging, seconds, second),
    );
    const sections: ReturnType<typeof rootSections> = rootSections(
      silent,
      true,
    );
    /** A root that a base or a way leads is not looked for, and neither is one that stands for good. */
    const isLoose = (body: number): boolean => {
      const by: ReturnType<typeof rootGiver> = rootGiver(
        silent,
        sections,
        body,
        second,
      );
      return typeof by === "number" ||
        (by === "rest" &&
        !staging.bodies[body]!.fixed);
    };
    const reach: Map<number, { root: boolean; readonly coordinates: Set<number> }> = new Map();
    for (
      const { body, root, coordinates } of
      statements.flatMap((number) => reads.statements[number]!.may)
    ) {
      const { rig } = staging.bodies[body]!;
      const own = reach.get(body) ??
        { root: false, coordinates: new Set<number>() };
      reach.set(body, own);
      own.root ||= root && isLoose(body);
      for (const one of coordinates)
        if (
        !stated(body, one) &&
        rig.coordinates[one]!.least < rig.coordinates[one]!.most
      )
        own.coordinates.add(one);
    }
    const unknowns: readonly IAutoMovieResolvedPart.IUnknown[] = openTied(
      staging,
      [...reach]
        .sort(([a], [b]) => a - b)
        .map(([body, { root, coordinates }]) => ({ body, root, coordinates: Int32Array.from(coordinates).sort() })),
      stated,
    );
    const until: IStated = statedUntil(silent, second);
    const near: IAutoMovieStagingResult<IAutoMovieResolvedPose> = nearTarget(
      silent,
      pieces,
      {
        second,
        statements,
        open: unknowns,
        roots: unknowns.flatMap(({ body, root }) => (root ? [body] : [])),
      },
      stated,
      until,
      solved,
    );
    if (!near.success) return near;
    return solveSecond(silent, {
      unit: `${staging.staging.id}/${nameSecond(timed, second)}/kept`,
      second,
      pieces,
      open: unknowns,
      stated: until,
      solved,
      needed: statements,
      near: near.value,
    });
  }

  /** Read some values of a statement at the seconds of their moments. */
  function measure(
    statement: number,
    values: readonly Value[],
    at: Float64Array,
  ): IAutoMovieStagingResult<IFound> {
    const { frames } = staging.statements[statement]!;
    const places: Kept[] = [];
    const directions: Partial<Record<keyof IAutoMovieDirections, number>> = {};
    for (const { moment, of } of values) {
      const second: number = at[moment]!;
      const placed: ReturnType<typeof keptFrames> = keptFrames(
        { ...timed, schedule: { ...schedule, seconds: at } },
        of.type === "frame" ? [frames[of.frame]!] : frames.slice(0, 2),
        second,
        "left",
        poseAt,
      );
      if (!placed.success) return placed;
      if (of.type === "frame") {
        places.push(
          ...placed.value.filter(({ frame }) => frame.type === "derived" && frame.rule.type === "held" && frame.moment === moment),
        );
        continue;
      }
      const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = poseAt(
        second,
        "left",
      );
      if (!pose.success) return pose;
      const pair: ReturnType<typeof placeFramesIn> = placeFramesIn({
        passes,
        staging,
        pose: pose.value,
        frames: frames.slice(0, 2),
        relations: relationsRead(staging, at, frames.slice(0, 2), second),
        kept: placed.value,
      });
      if (!pair.success) return pair;
      directions[of.direction] =
        directionsBetween(pair.value[0]!.at, pair.value[1]!.at)[Reading.DIRECTION_NAMES.indexOf(of.direction)]!;
    }
    return {
      success: true,
      value: { frames: places, directions, values: new Set(values) },
    };
  }
}
type Value = IAutoMovieResolvedReads.IValue;

type Kept = AutoMovieKinematicsFrameReading.IKept;

/** What was found for the values of one statement. */
interface IFound {
  /** Frames that stay, with their places in the world. */
  readonly frames: readonly Kept[];

  /** Directions that keep a value, with that value. */
  readonly directions: Readonly<Partial<Record<keyof IAutoMovieDirections, number>>>;

  /** The values that need no other moment any more. */
  readonly values: ReadonlySet<Value>;
}

/** A staging in which the found numbers stand, and what it reads without them. */
function withValues(timed: ITimed, found: ReadonlyMap<number, IFound>): ITimed {
  if (found.size === 0) return timed;
  const { staging, reads } = timed;
  return {
    ...timed,
    staging: {
      ...staging,
      statements: staging.statements.map((one, number) => {
        const own: IFound | undefined = found.get(number);
        if (own === undefined) return one;
        const keptMap: ReadonlyMap<IAutoMovieResolvedFrame, Kept["at"]> = new Map(
          own.frames.map(({ frame, at }) => [frame, at]),
        );
        return {
          ...one,
          statement: holdValues(one.statement, own),
          frames: one.frames.map((frame) => standFrame(frame, keptMap)),
        };
      }),
    },
    reads: {
      ...reads,
      statements: reads.statements.map((one, number) => {
        const own: IFound | undefined = found.get(number);
        return own === undefined
          ? one
          : {
              ...one,
              values: one.values.filter((value) => !own.values.has(value)),
            };
      }),
    },
  };
}

/** The same statement with directions held at numbers. */
function holdValues(
  statement: IAutoMovieResolvedStatement["statement"],
  { directions }: IFound,
): IAutoMovieResolvedStatement["statement"] {
  const held = Object.fromEntries(
    Object.entries(directions).map(([direction, value]) => [
      direction,
      { type: "held" as const, value },
    ]),
  );
  if (statement.type === "relation")
    return { ...statement, hold: { ...statement.hold, ...held } };
  if (statement.type === "goal" && statement.aim.type === "frame")
    return { ...statement, aim: { ...statement.aim, hold: { ...statement.aim.hold, ...held } } };
  return statement;
}

/** The same frame with each frame inside it that stays standing in the world. */
function standFrame(
  root: IAutoMovieResolvedFrame,
  kept: ReadonlyMap<IAutoMovieResolvedFrame, Kept["at"]>,
): IAutoMovieResolvedFrame {
  if (root.type !== "derived" || kept.size === 0) return root;
  const direct = kept.get(root);
  if (direct !== undefined)
    return { type: "fixed", body: -1, link: -1, site: -1, transform: direct };
  interface IEntry {
    readonly frame: Extract<IAutoMovieResolvedFrame, { readonly type: "derived" }>;
    index: number;
    readonly children: IAutoMovieResolvedFrame[];
    changed: boolean;
  }
  const stack: IEntry[] = [
    { frame: root, index: 0, children: new Array(root.of.length), changed: false },
  ];
  let result: IAutoMovieResolvedFrame = root;
  while (stack.length > 0) {
    const top = stack[stack.length - 1]!;
    if (top.index < top.frame.of.length) {
      const child: IAutoMovieResolvedFrame = top.frame.of[top.index]!;
      if (child.type !== "derived") {
        top.children[top.index] = child;
        ++top.index;
        continue;
      }
      const match = kept.get(child);
      if (match !== undefined) {
        top.children[top.index] = {
          type: "fixed",
          body: -1,
          link: -1,
          site: -1,
          transform: match,
        };
        top.changed = true;
        ++top.index;
        continue;
      }
      stack.push({
        frame: child,
        index: 0,
        children: new Array(child.of.length),
        changed: false,
      });
      continue;
    }
    stack.pop();
    const built: IAutoMovieResolvedFrame = top.changed
      ? { ...top.frame, of: top.children }
      : top.frame;
    if (stack.length === 0) {
      result = built;
    } else {
      const parent = stack[stack.length - 1]!;
      parent.children[parent.index] = built;
      if (built !== top.frame) parent.changed = true;
      ++parent.index;
    }
  }
  return result;
}
