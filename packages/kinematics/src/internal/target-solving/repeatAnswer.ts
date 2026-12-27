import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { relativeTo } from "../frame-moving/relativeTo";
import { bodyOfLink } from "../frame-owners/bodyOfLink";
import { sameContent } from "../frame-reading/sameContent";
import { isCoupled } from "../joint-keeping/isCoupled";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { hasCurve } from "../staging-opening/hasCurve";
import type { IPoseSolids } from "./IPoseSolids";
import type { IPosedTarget } from "./IPosedTarget";
import type { IStartOf } from "./IStartOf";
import { asksSame } from "./asksSame";
import { isGoalMet } from "./isGoalMet";

/**
 * Take over the answer that some joints got at an earlier target when their question is still the same.
 *
 * Joints that close on a thing in the same hand ask only for distances, and a distance does not change
 * when both sides move together. So the arm may have moved in between, and any other joint with it. A
 * question of another kind can read the world, and is the same only where nothing that it reads has moved.
 *
 * Wishes that ask the same under another number are one question, as each pass of a repeated act states them.
 *
 * The joints have to begin where they did then, or where that answer took them when it met everything.
 * In the second case the thing may also have slipped, as long as the distances are still met. The joints
 * stay then, because a movement within the tolerance is one that nothing asks for.
 *
 * @param near The pose from which the departure is counted, with all loads at their places.
 * @param answered The targets before, with those of the same pass.
 * @returns `null` where the question has to be asked.
 */
export function repeatAnswer(
  timed: ITimed,
  { pieces, part, second, near, starts, solids }: {
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    readonly part: IAutoMovieResolvedPart;
    readonly second: number;
    readonly near: IAutoMovieResolvedPose;
    readonly starts: IStartOf;
    readonly solids: IPoseSolids | null;
  },
  answered: readonly IPosedTarget[],
): AutoMovieKinematicsPoseSolve.ISolved | null {
  const { passes, staging, reads, schedule: { seconds } } = timed;
  const [unknown, ...others] = part.unknowns;
  if (
    unknown === undefined ||
    others.length > 0 ||
    unknown.root ||
    !Array.from(part.statements).every(isLasting)
  )
    return null;
  const { body, coordinates } = unknown;
  const { rig } = staging.bodies[body]!;
  const start: IAutoMovieResolvedPose.IBody | undefined = bodyIn(near, body);
  if (start === undefined || start.rates !== null || start.velocity !== null)
    return null;
  if (
    coordinates.some((one) => rig.coordinates[one]!.link < 1 || isCoupled(rig, one))
  )
    return null;

  let latest: IPosedTarget | undefined;
  let at = -1;
  for (const one of answered) {
    if (one.second >= second || (latest &&
      one.second < latest.second))
      continue;
    const index = one.knot.asked.findIndex(isSamePart);
    if (index < 0) continue;
    latest = one;
    at = index;
  }
  if (!latest) return null;
  const recent = take(latest, at, false);
  if (recent || answered.length === 1) return recent;

  // An intervening pass may have started elsewhere. Only try earlier answers
  // from exactly this pose and source, most recent first (last wins a tie).
  const earlier: { target: IPosedTarget; index: number }[] = [];
  for (const target of answered) {
    if (target === latest || target.second >= second) continue;
    const index = target.knot.asked.findIndex(isSamePart);
    if (index < 0 || !sameContent(near, target.near)) continue;
    if (
      coordinates.every((one) => starts(body, one) === target.starts(body, one))
    )
      earlier.push({ target, index });
  }
  earlier.sort((a, b) => a.target.second - b.target.second);
  for (let i = earlier.length - 1; i >= 0; --i) {
    const { target, index } = earlier[i]!;
    const result = take(target, index, true);
    if (result) return result;
  }
  return null;

  function take(
    before: IPosedTarget,
    index: number,
    earlier: boolean,
  ): AutoMovieKinematicsPoseSolve.ISolved | null {
    const answer = before.knot.parts[index];
    if (!answer) return null;
    const found = bodyIn(answer.pose, body);
    if (!found || found.rates !== null || (earlier &&
      found.velocity !== null))
      return null;
    const answers = renumber(before.knot.asked[index]!, answer.answers);
    const { second: then, near: begun, starts: startsThen, knot: { pose: stood } } = before;
    const from: IAutoMovieResolvedPose.IBody | undefined = bodyIn(begun, body);
    const isMet: boolean = answer.answers.every(
      ({ outcome }) => outcome.type === "met",
    );
    // What stands against a miss is named by the statements of its own time.
    if (!isMet && (earlier || answers !== answer.answers)) return null;
    const stays = (one: number): boolean => isMet &&
      starts(body, one) !== "rest" &&
      isNear(one, found.values[one]);
    if (!coordinates.every((one) =>
      (starts(body, one) === startsThen(body, one) && isNear(one, from?.values[one])) || stays(one))) return null;

    const values: Float64Array = start!.values.slice();
    for (const one of coordinates) values[one] = found.values[one]!;
    const own: IAutoMovieResolvedPose.IBody = { ...start!, values };
    const now: IAutoMovieResolvedPose = {
      bodies: near.bodies.map((one) => (one === start ? own : one)),
    };
    const statements: readonly number[] = Array.from(part.statements);
    const isDistances: boolean = statements.every(isDistance);
    const isSame: boolean = isDistances
      ? isCarriedAlong(now, stood)
      : isStill(now, stood);
    if (
      !isSame &&
      !(isDistances &&
      coordinates.every(stays) &&
      statements.every((
      one,
    ) => isGoalMet(timed, pieces, one, now, second)))
    )
      return null;
    return isClear(isSame && !earlier, now, then)
      ? { ...answer, answers, pose: { bodies: [own] }, rounds: 0 }
      : null;
  }

  /** The answers under the numbers of the statements that ask now. */
  function renumber(
    { statements }: IAutoMovieResolvedPart,
    given: AutoMovieKinematicsPoseSolve.ISolved["answers"],
  ): AutoMovieKinematicsPoseSolve.ISolved["answers"] {
    if (isSameList(statements, part.statements)) return given;
    return given.map((one) => ({
      ...one,
      statement: part.statements[statements.indexOf(one.statement)] ?? one.statement,
    }));
  }

  /** Whether a wish asks the same at each second of its time and reads no other one. */
  function isLasting(index: number): boolean {
    const { statement, frames }: IAutoMovieResolvedStatement = staging.statements[index]!;
    return statement.type === "goal" && !hasCurve(statement) && reads.statements[index]!.values.length === 0 &&
      frames.every(({ type }) => type === "fixed");
  }

  function isDistance(index: number): boolean {
    const { statement }: IAutoMovieResolvedStatement = staging.statements[index]!;
    return statement.type === "goal" &&
      statement.aim.type === "measure" &&
      statement.aim.measure.type === "clearance";
  }

  function isSamePart(
    { statements, unknowns }: IAutoMovieResolvedPart,
  ): boolean {
    return unknowns.length === 1 && unknowns[0]!.body === body && !unknowns[0]!.root &&
      isSameList(unknowns[0]!.coordinates, coordinates) && statements.length === part.statements.length &&
      statements.every((one, index) => one === part.statements[index] ||
        asksSame(staging.statements[one]!, staging.statements[part.statements[index]!]!));
  }

  function isNear(coordinate: number, value: number | undefined): boolean {
    return value !== undefined && Math.abs(start!.values[coordinate]! - value) <=
      AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate, tolerance: staging.staging.tolerance });
  }

  /** Whether all that is read stands in the world where it stood, beside the joints themselves. */
  function isStill(
    now: IAutoMovieResolvedPose,
    stood: IAutoMovieResolvedPose,
  ): boolean {
    const read: ReadonlySet<number> = new Set(
      Array.from(part.statements).flatMap((index) =>
        reads.statements[index]!.unknowns.map((one) => one.body),
      ),
    );
    // A small rotation at a root can move a distant target by much more
    // than its own tolerance. Only identical inputs prove the same answer.
    for (const body of read) {
      const first = bodyIn(now, body);
      const other = bodyIn(stood, body);
      if (
        !first ||
        !other ||
        !sameContent(first.root, other.root) ||
        !sameContent(first.values, other.values)
      )
        return false;
    }
    return true;
  }

  /** Whether each solid of the distances stands to the link that bears the joints as it stood. */
  function isCarriedAlong(
    now: IAutoMovieResolvedPose,
    stood: IAutoMovieResolvedPose,
  ): boolean {
    if (solids === null) return false;
    const bearer: number = bearerOf();
    const links: ReadonlySet<number> = new Set(
      solids.solids.pairs.flatMap(({ pair, statement }) =>
        statement !== null && part.statements.includes(statement)
          ? [pair.a, pair.b]
          : [],
      ),
    );
    const [here, there] = [now, stood].map(prepareSweep) as [ISweep, ISweep];
    const [held, heldThen] = [here(body), there(body)];
    if (links.size === 0 || held === null || heldThen === null) return false;
    return [...links].every((link) => {
      const other: number = bodyOfLink(solids.first, link);
      const [to, toThen] = [here(other), there(other)];
      if (to === null || toThen === null) return false;
      const local: number = link - solids.first[other]!;
      const six: Float64Array = directionsBetween(
        relativeTo(frameIn(held, bearer), frameIn(to, local)),
        relativeTo(frameIn(heldThen, bearer), frameIn(toThen, local)),
      );
      const { distance, angle } = staging.staging.tolerance;
      return AutoMovieGeometryVector3.length({ x: six[0]!, y: six[1]!, z: six[2]! }) <= distance &&
        AutoMovieGeometryVector3.length({ x: six[3]!, y: six[4]!, z: six[5]! }) <= angle;
    });
  }

  /** The nearest link above all of the joints. */
  function bearerOf(): number {
    const moved: readonly number[] = Array.from(
      coordinates,
      (one) => rig.coordinates[one]!.link,
    );
    let link: number = rig.links[moved[0]!]!.parent;
    while (!moved.every((one) => link < one && one <= rig.links[link]!.last))
      link = rig.links[link]!.parent;
    return link;
  }

  /**
   * Whether the answer keeps the distances too that its joints were not judged for.
   *
   * @param isSame Whether what was kept then stands as it stood.
   */
  function isClear(
    isSame: boolean,
    now: IAutoMovieResolvedPose,
    then: number,
  ): boolean {
    if (solids === null) return true;
    const { solids: { bodies, pairs, slack }, first } = solids;
    const fresh = pairs.filter(({ statement }) => {
      if (statement === null) return true;
      if (part.statements.includes(statement)) return false;
      if (!isSame) return true;
      const { start: begin, end } = statementInterval(
        staging,
        seconds,
        statement,
      );
      return then < begin || end < then;
    });
    if (fresh.length === 0) return true;
    const sweep: ISweep = prepareSweep(now);
    const places: Float64Array = new Float64Array(7 * bodies.links.length);
    for (
      const one of
      new Set(
        fresh.flatMap(({ pair }) => [
          bodyOfLink(first, pair.a),
          bodyOfLink(first, pair.b),
        ]),
      )
    ) {
      const frames: Float64Array | null = sweep(one);
      if (frames === null) return false;
      places.set(frames, 7 * first[one]!);
    }
    const { value } = AutoMoviePhysicsClearanceReading.read({
      bodies,
      places,
      pairs: fresh.map(({ pair }) => pair),
      near: slack + staging.staging.tolerance.distance,
    });
    return fresh.every(
      ({ pair }, index) => (value[index]?.distance ?? -Infinity) >= pair.gap,
    );
  }

  function prepareSweep(pose: IAutoMovieResolvedPose): ISweep {
    const known: Map<number, Float64Array | null> = new Map();
    return (index) => {
      let frames: Float64Array | null | undefined = known.get(index);
      if (frames === undefined) {
        const one: IAutoMovieResolvedPose.IBody | undefined = bodyIn(
          pose,
          index,
        );
        const swept = one &&
          passes.sweepTree({ rig: staging.bodies[index]!.rig, pose: one, want: {} });
        known.set(index, frames = swept?.success ? swept.value.frames : null);
      }
      return frames;
    };
  }
}

/** Gives the frames of all links of a body in a pose, or `null` where it has no place. */
type ISweep = (body: number) => Float64Array | null;

function bodyIn(
  { bodies }: IAutoMovieResolvedPose,
  body: number,
): IAutoMovieResolvedPose.IBody | undefined {
  return bodies.find((one) => one.body === body);
}

function isSameList(a: Int32Array, b: Int32Array): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function frameIn(frames: Float64Array, link: number): IAutoMovieRigidTransform {
  const [x, y, z, a, b, c, d] = frames.subarray(7 * link, 7 * link + 7) as unknown as readonly [number, number, number, number, number, number, number];
  return { position: { x, y, z }, rotation: { x: a, y: b, z: c, w: d } };
}
