import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { relativeTo } from "../frame-moving/relativeTo";
import { bodyOfLink } from "../frame-owners/bodyOfLink";
import { isCoupled } from "../joint-keeping/isCoupled";
import type { ITimed } from "../leg-solving/ITimed";
import { sameInput } from "../span-recalling/sameInput";
import { hasCurve } from "../staging-opening/hasCurve";
import type { IPoseSolids } from "./IPoseSolids";
import type { IPosedTarget } from "./IPosedTarget";
import type { IStartOf } from "./IStartOf";
import { approachOf } from "./approachOf";
import { asksSame } from "./asksSame";
import { isGoalMet } from "./isGoalMet";
import { prepareCostComparison } from "./prepareCostComparison";
import { prepareTargetReader } from "./prepareTargetReader";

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
 * stay then, because a movement within the tolerance is one that nothing asks for. Any other joint that
 * bounds their range has to stand where it stood.
 *
 * @param near The pose from which the departure is counted, with all loads at their places.
 * @param answered Earlier targets or the pass's time-ordered answers for a joint.
 * @returns `null` where the question has to be asked.
 */
export function repeatAnswer(
  timed: ITimed,
  { pieces, part, second, near, starts, solids, kept = [] }: {
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    readonly part: IAutoMovieResolvedPart;
    readonly second: number;
    readonly near: IAutoMovieResolvedPose;
    readonly starts: IStartOf;
    readonly solids: IPoseSolids | null;
    readonly kept?: readonly AutoMovieKinematicsPoseSolve.IKept[];
  },
  answered: readonly IPosedTarget[] | ((body: number, coordinate: number, before: number) => Iterable<IPosedTarget>),
  sameCosts: ReturnType<typeof prepareCostComparison> = prepareCostComparison(timed),
  repeatReader?: ReturnType<typeof prepareTargetReader>,
): AutoMovieKinematicsPoseSolve.ISolved | null {
  const { passes, staging, reads } = timed;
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
  // A latch holds what it caught, so its joint need not stand as before.
  if (
    coordinates.length === 0 || coordinates.some((one) => rig.coordinates[one]!.link < 1 || isCoupled(rig, one)) ||
    rig.couplings.some((one) => one.type === "latch" && coordinates.includes(one.locked))
  )
    return null;
  const outside: readonly number[] = boundsOutside();

  // The same part must contain its first joint. Visit the last solve at a
  // tie first, and require identical starts after the latest matching part.
  const candidates = typeof answered === "function"
    ? answered(body, coordinates[0]!, second)
    : answered.length < 2 ? answered : [...answered].sort((a, b) => a.second - b.second).reverse();
  let earlier: boolean = false;
  for (const target of candidates) {
    if (target.second >= second) continue;
    const index = target.knot.asked.findIndex(isSamePart);
    if (index < 0) continue;
    if (target.reported) return null;
    if (earlier && (!sameInput(near, target.near) ||
      !coordinates.every((one) => starts(body, one) === target.starts(body, one)))) continue;
    const result = take(target, index, earlier);
    if (result) return result;
    earlier = true;
  }
  return null;

  function take(
    before: IPosedTarget,
    index: number,
    earlier: boolean,
  ): AutoMovieKinematicsPoseSolve.ISolved | null {
    const answer = before.knot.parts[index];
    if (!answer || answer.stopped !== "settled") return null;
    if (!sameCosts(body, coordinates, before.second, second)) return null;
    if (!sameOpenings(before.knot.asked[index]!, before.knot.kept ?? [])) return null;
    const found = bodyIn(answer.pose, body);
    if (!found || found.rates !== null || (earlier &&
      found.velocity !== null))
      return null;
    const answers = renumber(before.knot.asked[index]!, answer.answers);
    const { near: begun, starts: startsThen, knot: { pose: stood } } = before;
    const from: IAutoMovieResolvedPose.IBody | undefined = bodyIn(begun, body);
    // The range is another one where what bounds it has moved.
    const last: IAutoMovieResolvedPose.IBody | undefined = bodyIn(stood, body);
    if (outside.some((one) => !Object.is(start!.values[one], last?.values[one])))
      return null;
    const isMet: boolean = answer.answers.every(
      ({ outcome }) => outcome.type === "met",
    );
    // What stands against a miss is named by the statements of its own time.
    if (!isMet && (earlier || answers !== answer.answers)) return null;
    const stays = (one: number): boolean => isMet &&
      starts(body, one) !== "rest" &&
      Object.is(start!.values[one], found.values[one]);
    if (!coordinates.every((one) =>
      (starts(body, one) === startsThen(body, one) && Object.is(start!.values[one], from?.values[one])) || stays(one))) return null;

    const values: Float64Array = start!.values.slice();
    for (const one of coordinates) values[one] = found.values[one]!;
    const own: IAutoMovieResolvedPose.IBody = { ...start!, values };
    const now: IAutoMovieResolvedPose = {
      bodies: near.bodies.map((one) => (one === start ? own : one)),
    };
    const statements: readonly number[] = Array.from(part.statements);
    const isDistances: boolean = statements.every(isDistance);
    if (isDistances) {
      const carried = carriedMotion(now, stood);
      // Re-expressing an offset in a moving frame rounds both its place
      // and its turn. Only the current solids can prove the new gap.
      if (carried !== "still" && (!isMet ||
        (carried !== "together" && !coordinates.every(stays)) ||
        !statements.every((one) => isGoalMet(timed, pieces, one, now, second)))) return null;
    } else if (!isStill(now, stood)) return null;
    return isClear(now)
      ? { ...answer, answers, pose: { bodies: [own] }, rounds: 0 }
      : null;
  }

  /** Coordinates outside the question whose values bound the joints in it: leaders of a range and the rest of a ball. */
  function boundsOutside(): readonly number[] {
    const found: Set<number> = new Set();
    for (const one of coordinates) {
      const { by, link, motion } = rig.coordinates[one]!;
      if (by !== null) found.add(by.coordinate);
      if (motion === "turn" || motion === "slide") continue;
      const { first, count } = rig.links[link]!;
      for (let offset: number = 0; offset < count; ++offset)
        found.add(first + offset);
    }
    return [...found].filter((one) => !coordinates.includes(one));
  }

  /**
   * A single clearance goal starts at its solved opening. Several contacts
   * may also restart together from a common opening. Compare the grouping
   * and the values used by departPose, even when the current pose is still.
   */
  function sameOpenings(
    previous: IAutoMovieResolvedPart,
    earlier: readonly AutoMovieKinematicsPoseSolve.IKept[],
  ): boolean {
    if (!kept.length && !earlier.length) return true;
    const openings = (
      numbers: Int32Array,
      poses: readonly AutoMovieKinematicsPoseSolve.IKept[],
    ) => {
      const groups = new Map<number, number[]>();
      for (const [i, number] of numbers.entries()) {
        const resolved = staging.statements[number]!;
        const { statement } = resolved;
        if (statement.type !== "goal" || statement.aim.type !== "measure" ||
          statement.aim.measure.type !== "clearance" || statement.aim.within.most === undefined ||
          statement.approach?.from === undefined) continue;
        const approach = approachOf(resolved);
        if (!approach || approach.from === null || approach.own.length) continue;
        const group = groups.get(approach.from);
        if (group) group.push(i);
        else groups.set(approach.from, [i]);
      }
      return Array.from(groups).flatMap(([moment, members]) => {
        if (numbers.length > 1 && members.length < 2) return [];
        const source = poses.find((one) => one.moment === moment);
        const own = source && bodyIn(source.pose, body);
        return own ? [{ members, values: own.values }] : [];
      });
    };
    const now = openings(part.statements, kept);
    const then = openings(previous.statements, earlier);
    return now.length === then.length && now.every(({ members, values }, i) => {
      const old = then[i]!;
      return members.length === old.members.length && members.every((n, j) => n === old.members[j]) &&
        coordinates.every((n) => Object.is(values[n], old.values[n]));
    });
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
    if (
      hasCurve(statement) ||
      reads.statements[index]!.values.length > 0 ||
      !frames.every(({ type }) => type === "fixed")
    )
      return false;
    if (statement.type === "goal") return true;
    // A standing non-rolling frames relation with no cord curve or kept direction asks the same pose at every second.
    return (
      statement.type === "relation" &&
      statement.meet === "frames" &&
      statement.cord === undefined &&
      Object.values(statement.hold ?? {}).every(
        (direction) => direction === undefined || direction.type !== "kept",
      )
    );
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

  /** Whether all that is read stands in the world where it stood, beside the joints themselves. */
  function isStill(
    now: IAutoMovieResolvedPose,
    stood: IAutoMovieResolvedPose,
  ): boolean {
    // Map each read body to the coordinates actually read by `part.statements`,
    // or `null` when a mass/balance dependency reads the entire body's posture.
    const readCoords = new Map<number, Set<number> | null>();
    const requireWhole = (b: number): void => {
      readCoords.set(b, null);
    };
    const ensureBody = (b: number): Set<number> | null => {
      if (!readCoords.has(b)) {
        const set = new Set<number>();
        readCoords.set(b, set);
        return set;
      }
      return readCoords.get(b)!;
    };
    for (let s: number = 0; s < part.statements.length; ++s) {
      const index: number = part.statements[s]!;
      const stmtReads = reads.statements[index]!;
      for (let m: number = 0; m < stmtReads.masses.length; ++m)
        requireWhole(stmtReads.masses[m]!);
      for (const one of stmtReads.unknowns) {
        const set = ensureBody(one.body);
        if (set === null) continue;
        for (let k: number = 0; k < one.coordinates.length; ++k)
          set.add(one.coordinates[k]!);
      }
      const { frames } = staging.statements[index]!;
      for (let f: number = 0; f < frames.length; ++f) {
        const frame = frames[f]!;
        if (frame.type !== "fixed" || frame.body < 0) continue;
        const set = ensureBody(frame.body);
        if (set === null) continue;
        const bodyRig = staging.bodies[frame.body]!.rig;
        const chain = new Set<number>();
        let link: number = frame.link;
        while (link > 0 && link < bodyRig.links.length && !chain.has(link)) {
          chain.add(link);
          link = bodyRig.links[link]!.parent;
        }
        if (chain.size > 0) {
          for (let c: number = 0; c < bodyRig.coordinates.length; ++c)
            if (chain.has(bodyRig.coordinates[c]!.link)) set.add(c);
        }
      }
    }
    // A small rotation at a root can move a distant target by much more
    // than its own tolerance. Only identical read inputs prove the same answer.
    for (const [b, coords] of readCoords) {
      const first = bodyIn(now, b);
      const other = bodyIn(stood, b);
      if (
        !first ||
        !other ||
        !sameInput(first.root, other.root) ||
        !sameInput(first.parted, other.parted)
      )
        return false;
      if (coords === null) {
        if (!sameInput(first.values, other.values)) return false;
      } else {
        for (const c of coords)
          if (!Object.is(first.values[c], other.values[c])) return false;
      }
    }
    return true;
  }

  /** Whether each solid of the distances stands to the link that bears the joints as it stood. */
  function carriedMotion(
    now: IAutoMovieResolvedPose,
    stood: IAutoMovieResolvedPose,
  ): "still" | "together" | "different" {
    if (solids === null) return "different";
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
    if (links.size === 0 || held === null || heldThen === null) return "different";
    const present = frameIn(held, bearer);
    const previous = frameIn(heldThen, bearer);
    const still = sameInput(present, previous);
    for (const link of links) {
      const other: number = bodyOfLink(solids.first, link);
      const [to, toThen] = [here(other), there(other)];
      if (to === null || toThen === null ||
        !sameInput(bodyIn(now, other)?.parted, bodyIn(stood, other)?.parted)) return "different";
      const local: number = link - solids.first[other]!;
      const a = frameIn(to, local);
      const b = frameIn(toThen, local);
      if (still) {
        if (!sameInput(a, b)) return "different";
        continue;
      }
      const first = relativeTo(present, a);
      const last = relativeTo(previous, b);
      // This comparison only nominates a common rigid move for a fresh
      // distance reading. It never accepts a clearance by itself.
      const p = first.position;
      const q = last.position;
      const r = first.rotation;
      const s = last.rotation;
      const same = (x: number, y: number): boolean =>
        Math.abs(x - y) <= 16 * Number.EPSILON * Math.max(1, Math.abs(x), Math.abs(y));
      if (!same(p.x, q.x) || !same(p.y, q.y) || !same(p.z, q.z) ||
        !same(r.x, s.x) || !same(r.y, s.y) || !same(r.z, s.z) || !same(r.w, s.w)) return "different";
    }
    return still ? "still" : "together";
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

  /** Other pairs can change independently of the links of a clearance wish. */
  function isClear(now: IAutoMovieResolvedPose): boolean {
    if (solids === null) return true;
    const { solids: { pairs, slack }, first } = solids;
    const fresh = pairs.filter(({ statement }) => statement === null || !part.statements.includes(statement));
    if (fresh.length === 0) return true;
    const links = new Map<number, Set<number>>();
    for (const { pair } of fresh)
      for (const link of [pair.a, pair.b]) {
        const body = bodyOfLink(first, link);
        if (body < 0) return false;
        const local = link - first[body]!;
        const own = links.get(body);
        if (own) own.add(local);
        else links.set(body, new Set([local]));
      }
    repeatReader ??= prepareTargetReader();
    const reader = repeatReader({ ...solids.solids, pairs: fresh });
    const places = new Float64Array(reader.width);
    for (const [body, wanted] of links) {
      const pose = bodyIn(now, body);
      if (!pose) return false;
      const swept = passes.sweepTree({
        rig: staging.bodies[body]!.rig, pose, want: { links: Int32Array.from(wanted) },
      });
      if (!swept.success) return false;
      for (const link of wanted) {
        const at = 7 * link;
        if (at < 0 || at + 7 > swept.value.frames.length) return false;
        places.set(swept.value.frames.subarray(at, at + 7), 7 * first[body]! + at);
      }
    }
    const reading = reader.read(places, slack + staging.staging.tolerance.distance);
    return reading.success && fresh.every(
      ({ pair }, index) => (reading.value[index]?.near ?? -Infinity) >= pair.gap,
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
