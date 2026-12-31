import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagedParted,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import { rigidFrame } from "../frame-moving/rigidFrame";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { movesLink } from "../frame-owners/movesLink";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { couplingCoordinates } from "../least-work/couplingCoordinates";
import { lengthOf } from "../least-work/lengthOf";
import { movingBodies } from "../least-work/movingBodies";
import { addressKey } from "../staging-reading/addressKey";
import type { ISeam } from "./ISeam";
import type { ReadMotion } from "./ReadMotion";
import type { ReportFinding } from "./ReportFinding";
import { SEAM_ROUNDING } from "./SEAM_ROUNDING";
import { isStill } from "./isStill";
import { joltedBodies } from "./joltedBodies";
import { keyedCuts } from "./keyedCuts";
import { readSeams } from "./readSeams";
import { stopsBlow } from "./stopsBlow";

/**
 * Test that nothing jumps where no event of the same second says so.
 *
 * A value may jump at a change of its body alone, and a rate at each event that names
 * the body or at a blow that reaches it, by `joltedBodies`. A body that passes from one holder to another is compared in the world, so
 * its new holder may change its rate and never its place. The same holds for a link where it
 * comes off, whose curves are a root of their own from then on. A rate that differs by less than
 * the tolerance of its value for each second does not jump, as in the check of a movement.
 * An impact is a knot of everything that moves in its bodies, because a contact in the
 * middle of a smooth piece would have no effect.
 */
export function checkSeams(
  { bodies, staging: { tolerance }, statements = [] }: Pick<IAutoMovieResolvedStaging, "bodies" | "staging"> & Partial<Pick<IAutoMovieResolvedStaging, "statements">>,
  motion: IAutoMovieStagedMotion,
  events: readonly IAutoMovieStagedEvent[],
  read: ReadMotion,
  report: ReportFinding,
  schedule?: IAutoMovieResolvedSchedule,
): void {
  const cuts = schedule && keyedCuts(statements, schedule);
  const abruptAdditions: Map<
    string,
    { readonly roots: Set<number>; readonly coordinates: Map<number, Set<number>> }
  > = new Map();
  for (const resolved of statements) {
    if (resolved.statement.type !== "addition" || resolved.statement.ramp !== 0)
      continue;
    const key: string = addressKey(resolved.address);
    const roots: Set<number> = new Set();
    const coordinates: Map<number, Set<number>> = new Map();
    const addCoord = (bodyNumber: number, index: number): void => {
      let set: Set<number> | undefined = coordinates.get(bodyNumber);
      if (set === undefined) {
        set = new Set();
        coordinates.set(bodyNumber, set);
      }
      set.add(index);
    };
    let coordIndex: number = 0;
    let frameIndex: number = 0;
    for (const on of resolved.statement.on) {
      if (on.type === "coordinate") {
        const use = resolved.coordinates[coordIndex++];
        if (use !== undefined)
          for (const index of use.coordinates) addCoord(use.body, index);
        continue;
      }
      const target = resolved.frames[2 * frameIndex];
      ++frameIndex;
      if (target === undefined) continue;
      const rigid = rigidFrame(target);
      if (rigid !== null && rigid.body >= 0) {
        const bodyEntry = bodies[rigid.body];
        if (bodyEntry === undefined) continue;
        if (!bodyEntry.fixed) roots.add(rigid.body);
        const moved: Set<number> = new Set();
        for (let c: number = 0; c < bodyEntry.rig.coordinates.length; ++c) {
          if (!movesLink(bodyEntry.rig, c, rigid.link)) continue;
          moved.add(c);
          addCoord(rigid.body, c);
        }
        // Include coordinates coupled to any moved coordinate on the target chain.
        let grew: boolean = moved.size > 0;
        while (grew) {
          grew = false;
          for (const coupling of bodyEntry.rig.couplings) {
            const tied: readonly number[] = couplingCoordinates(
              bodyEntry.rig,
              coupling,
            );
            if (!tied.some((c) => moved.has(c))) continue;
            for (const c of tied) {
              if (!moved.has(c)) {
                moved.add(c);
                addCoord(rigid.body, c);
                grew = true;
              }
            }
          }
        }
      } else {
        for (const b of bodiesOfFrame(target)) {
          const bodyEntry = bodies[b];
          if (bodyEntry === undefined) continue;
          if (!bodyEntry.fixed) roots.add(b);
          for (let c: number = 0; c < bodyEntry.rig.coordinates.length; ++c)
            addCoord(b, c);
        }
      }
    }
    abruptAdditions.set(key, { roots, coordinates });
  }
  const abruptAllows = (
    event: IAutoMovieStagedEvent,
    bodyNumber: number,
    channel: IChannel,
  ): boolean => {
    if (event.kind !== "begin" && event.kind !== "end") return false;
    const entry = abruptAdditions.get(addressKey(event.statement));
    if (entry === undefined) return false;
    return channel.kind === "root"
      ? entry.roots.has(bodyNumber)
      : entry.coordinates.get(bodyNumber)?.has(channel.index) === true;
  };
  const rootHasImpactKnot = (bodyNumber: number, second: number): boolean => {
    const body = motion.bodies[bodyNumber];
    if (body === undefined) return false;
    for (const placement of body.placements) {
      if (second < placement.interval.start || second > placement.interval.end)
        continue;
      if (
        readSeams(motion.curves[placement.place]!).changesRate(second) ||
        readSeams(motion.curves[placement.attitude]!).changesRate(second)
      )
        return true;
    }
    return false;
  };
  const influences = new Map<string, boolean>();
  for (const { address, statement } of statements)
    if (statement.type === "influence")
      influences.set(addressKey(address), statement.law.type === "impulse");
  const allowsRate = (event: IAutoMovieStagedEvent): boolean => {
    if (event.kind !== "begin" && event.kind !== "end")
      return event.kind !==
      "instant";
    const impulse = influences.get(addressKey(event.statement));
    return impulse === undefined || (impulse && event.kind === "begin");
  };
  const byBody = new Map<number, Map<number, IAutoMovieStagedEvent[]>>();
  const impacts = new Map<number, IAutoMovieStagedEvent[]>();
  const strikes = new Map<number, Set<number>>();
  for (const event of events) {
    const participants = new Set(event.bodies);
    if (event.kind === "impact" ||
      (event.kind === "begin" && influences.get(addressKey(event.statement)) === true)) {
      const hit = strikes.get(event.second);
      if (hit) for (const body of participants) hit.add(body);
      else strikes.set(event.second, participants);
    }
    for (const body of participants) {
      let own = byBody.get(body);
      if (!own) byBody.set(body, own = new Map());
      const here = own.get(event.second);
      if (here) here.push(event);
      else own.set(event.second, [event]);
      if (event.kind === "impact") {
        const hits = impacts.get(body);
        if (hits) hits.push(event);
        else impacts.set(body, [event]);
      }
    }
  }
  const jolted: Map<number, ReadonlySet<number>> = new Map();
  const joltedAt = (second: number): ReadonlySet<number> => {
    let reached: ReadonlySet<number> | undefined = jolted.get(second);
    if (reached === undefined) {
      // An instant or an ordinary contact has no impulse to propagate.
      // Avoid traversing the active relation graph at such a second.
      const hit = strikes.get(second);
      reached = !hit?.size ? new Set<number>() : joltedBodies(
        hit,
        motion.relations.filter(({ interval }) => interval.start <= second && second <= interval.end)
          .map(({ a, b }) => [...movingBodies(a), ...movingBodies(b)]),
        (body) => bodies[body] !== undefined && stopsBlow(bodies[body]!),
      );
      jolted.set(second, reached);
    }
    return reached;
  };
  for (
    const [number, { id, rig, exists, coordinates, placements, parted = [] }] of
    motion.bodies.entries()
  ) {
    const own = byBody.get(number);
    /** @param near Greatest difference of two rates that are one, in their unit. */
    const judge = (
      { second, what, value, rate, valueSpan, rateSpan, sides }: ISeam,
      near: number,
      channel: IChannel,
    ): void => {
      const here: readonly IAutoMovieStagedEvent[] = own?.get(second) ?? [];
      const cut = cuts?.get(second)?.get(number)?.get(channel.kind === "coordinate"
        ? channel.index : `${channel.field} ${channel.link}`);
      const stays: boolean = value <= valueSpan || cut?.value ||
        here.some(
          (event) =>
            event.kind === "change" || abruptAllows(event, number, channel),
        );
      const flows: boolean = rate <= Math.max(rateSpan, near) || cut?.rate ||
        here.some(allowsRate) || joltedAt(second).has(number);
      if (stays && flows) return;
      report({
        kind: "conflict", segments: ["bodies", number], value: [second, ...sides],
        expected: `An event of ${id} at ${second} s that explains the jump, or none`,
        reason: `${stays ? "The rate" : "The value"} of ${what} of ${id} jumps by ${stays ? rate : value} at ${second} s, where ${
          here.length ? `only ${here.map((event) => `${event.kind} of ${event.statement.path.join("/")}`).join(", ")} is` : "nothing is"} stated.`,
        fix: stays ? "State what stops, strikes or lets go of the body there, or join both movements smoothly." : "Begin the later movement where the earlier one ends.",
      });
    };
    const impactEvents: readonly IAutoMovieStagedEvent[] = impacts.get(number) ?? [];
    const bodyFixed: boolean = bodies[number]?.fixed === true;
    // In a curve that comes again each pass has knots of its own, where a player changes the piece.
    const walk = (
      written: IAutoMovieStagedCurve,
      what: string,
      span: IAutoMovieMotionInterval,
      near: number,
      channel: IChannel,
    ): void => {
      if (
        written.repeats &&
        !written.terminal &&
        !written.repeats.rise.some((value) => value !== 0) &&
        isStill(written.coefficients, written.width)
      )
        return;
      const seams = readSeams(written);
      seams.walk(span, what, (seam) => judge(seam, near, channel));
      for (const event of impactEvents) {
        const { second } = event;
        if (
          second <= span.start ||
          second >= span.end ||
          !seams.insideMovement(second)
        )
          continue;
        // An unplanned loose rigid-body impact cuts the loose body's root curves; non-loose kinematic joints keep smooth pieces.
        const isLooseRigidImpact: boolean =
          event.relation === -1 && event.statement.path.length === 0;
        if (
          isLooseRigidImpact &&
          channel.kind === "coordinate" &&
          rootHasImpactKnot(number, second)
        )
          continue;
        // A fixed kinematic obstacle hit by a simulated loose rigid body does not split its prescribed joints.
        if (
          isLooseRigidImpact &&
          channel.kind === "coordinate" &&
          bodyFixed &&
          event.bodies.some((other) => other !== number && rootHasImpactKnot(other, second))
        )
          continue;
        report({
          kind: "conflict",
          segments: ["bodies", number],
          value: second,
          expected: `A knot of ${what} of ${id} at ${second} s`,
          reason: `An impact of ${id} at ${second} s lies inside a piece of ${what}, so it changes nothing there.`,
          fix: "Cut the movement at the second of the impact.",
        });
      }
    };
    coordinates.forEach((curve, index) => {
      const { of, axis } = rig.coordinates[index]!;
      const near: number = coordinateTolerance(
        bodies[number]!.rig,
        index,
        tolerance,
      );
      if (curve >= 0)
        for (const span of exists)
        walk(
          motion.curves[curve]!,
          `the coordinate ${axis === null ? of : `${of}.${axis}`}`,
          span,
          near,
          { kind: "coordinate", index },
        );
    });
    const walkFrame = (
      { interval, place, attitude }: Pick<IAutoMovieStagedParted, "interval" | "place" | "attitude">,
      of: string,
      link: number,
    ): void => {
      walk(
        motion.curves[place]!,
        `the place of ${of}`,
        interval,
        tolerance.distance,
        { kind: "root", field: "place", link },
      );
      walk(
        motion.curves[attitude]!,
        `the attitude of ${of}`,
        interval,
        AutoMovieGeometryMath.radians(tolerance.angle),
        { kind: "root", field: "attitude", link },
      );
    };
    const readSides = (second: number): readonly IAutoMovieStagedSampleBody[] =>
      (["left", "right"] as const).map(
        (side) => read({ second, side, rates: true }).bodies[number]!,
      );
    placements.forEach((placement, index) => {
      walkFrame(placement, "the root", 0);
      if (index === 0) return;
      const { start } = placement.interval;
      const [left, right] = readSides(start);
      comparePlaces(start, left!, right!, 0, "the root").forEach((seam, i) =>
        judge(seam, 0, { kind: "root", field: i === 0 ? "place" : "attitude", link: 0 }));
      // The player tells turning speeds in degrees.
      const [moves, turns] = compareRates(start, left!, right!, "the root");
      if (moves) judge(moves, tolerance.distance, { kind: "root", field: "place", link: 0 });
      if (turns) judge(turns, tolerance.angle, { kind: "root", field: "attitude", link: 0 });
    });
    for (const part of parted) {
      const { link, interval: { start } } = part;
      const of: string = `the link ${rig.links[link]!.id}`;
      walkFrame(part, of, link);
      const [left, right] = readSides(start);
      comparePlaces(start, left!, right!, link, of).forEach((seam, i) =>
        judge(seam, 0, { kind: "root", field: i === 0 ? "place" : "attitude", link }));
    }
  }
}

/** Which degree of freedom a seam belongs to. */
type IChannel =
  | { readonly kind: "root"; readonly field: "place" | "attitude"; readonly link: number }
  | { readonly kind: "coordinate"; readonly index: number };

/** Compare where a link stands on both sides of a second at which something else begins to place it. */
function comparePlaces(
  second: number,
  left: IAutoMovieStagedSampleBody,
  right: IAutoMovieStagedSampleBody,
  link: number,
  of: string,
): readonly ISeam[] {
  if (left.type === "absent" || right.type === "absent") return [];
  const [from, to] = [left, right].map(({ frames }) =>
    frames.subarray(7 * link, 7 * link + 3),
  );
  const [one, other] = [
    left.frames.subarray(7 * link + 3, 7 * link + 7),
    right.frames.subarray(7 * link + 3, 7 * link + 7),
  ];
  const along: number = one.reduce((sum, number, index) => sum + number * other[index]!, 0) < 0
    ? -1
    : 1;
  const turned: number = 2 *
    lengthOf(Array.from(one, (number, index) => along * other[index]! - number));
  return [
    {
      second,
      what: `the place of ${of}`,
      sides: [...from!, ...to!],
      value: apartOf(from!, to!),
      valueSpan: SEAM_ROUNDING * Math.max(1, lengthOf(to!)),
      rate: 0,
      rateSpan: 0,
    },
    {
      second,
      what: `the attitude of ${of}`,
      sides: [...one, ...other],
      value: turned,
      valueSpan: SEAM_ROUNDING,
      rate: 0,
      rateSpan: 0,
    },
  ];
}

/** Compare how a root moves and how it turns on both sides of a change of its holder. */
function compareRates(
  second: number,
  left: IAutoMovieStagedSampleBody,
  right: IAutoMovieStagedSampleBody,
  of: string,
): readonly ISeam[] {
  if (left.type === "absent" || right.type === "absent") return [];
  return ["place", "attitude"].map((what, index): ISeam => {
    const [one, other] = [left, right].map(({ velocities }) =>
      velocities!.subarray(3 * index, 3 * index + 3),
    );
    return {
      second,
      what: `the ${what} of ${of}`,
      sides: [...one!, ...other!],
      value: 0,
      valueSpan: 0,
      rate: apartOf(one!, other!),
      rateSpan: SEAM_ROUNDING * Math.max(1, lengthOf(other!)),
    };
  });
}

function apartOf(one: Float64Array, other: Float64Array): number {
  return lengthOf(Array.from(one, (number, index) => other[index]! - number));
}
