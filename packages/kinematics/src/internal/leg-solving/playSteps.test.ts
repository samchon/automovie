import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagingBase,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { AutoMovieKinematicsMotionBounding } from "../../services/AutoMovieKinematicsMotionBounding";
import { acceptStaged } from "../test/acceptStaged";
import { playSupport } from "../test/support/playSupport";
import { baseOf } from "../test/trial/baseOf";
import { facingInto } from "../test/trial/facingInto";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { turnBy } from "../test/trial/turnBy";

const when = playSupport.when;
const gravity = 9.80665;
const rounding = 1e-12;
/** Metres that the staging of `playSupport` lets a place miss. */
const allowed = 0.001;
/** Radians that it lets a turn miss, one degree. */
const allowedTurn = Math.PI / 180;
const sides = ["left", "right"] as const;
type Side = typeof sides[number];

const xyz = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const origin = TRIAL_ORIGIN.position;
const lateral = (side: Side): number => side === "left" ? 0.125 : -0.125;
const pair = (name?: string) => onBody("pair", name);
const place = (position: IAutoMovieVector3, rotation = TRIAL_ORIGIN.rotation) => ({ position, rotation });
const during = (from: number, to: number) => spanOf(when(from), when(to));

/** Hold a part of a foot on the floor, whose surface lets a sole bear on its whole patch. */
function pin(
  side: Side,
  from: number,
  to: number,
  position: IAutoMovieVector3 = xyz(lateral(side), 0, 0),
  part = "Sole",
  inFrame: IAutoMovieFrameReference = onBody("floor", "face"),
): IAutoMovieStagingRelation {
  return meetAt(side + part + when(from).id, during(from, to), offsetFrom(inFrame, position), pair(side + part));
}

function both(from: number, to: number, z = 0, y = 0): IAutoMovieStagingRelation[] {
  return sides.map((side) => pin(side, from, to, xyz(lateral(side), y, z)));
}

/** Pitches in degrees. Positive clinical hip flexion takes the thigh toward +Z. */
function posture(second: number, hip = 0, knee = 0, ankle = 0, stop = false, only?: Side) {
  const values: IAutoMovieStagingValue[] = sides.flatMap((side) =>
    ([["Thigh", -hip], ["Shank", knee], ["Foot", -ankle]] as const).map(([name, angle]) => ({
      of: side + name, axis: "x", value: only === undefined || only === side ? angle : 0,
      ...(stop ? { rate: 0 } : {}),
    })));
  return { at: when(second), values };
}

function legKeys(...keys: ReturnType<typeof posture>[]): IAutoMovieStagingStatement {
  return { type: "keys", id: "angles", body: "pair", pace: { type: "keyed" }, keys };
}

function rootKeys(...keys: readonly (readonly [number, IAutoMovieVector3, number?, number?])[]): IAutoMovieStagingBase {
  return baseOf("posture", "pair", spanOf(when(keys[0]![0]), when(keys.at(-1)![0])), [], {
    root: {
      in: TRIAL_WORLD,
      keys: keys.map(([second, point, pitch = 0, yaw = 0]) => ({
        at: when(second), place: place(point, yaw === 0 ? turnBy("x", pitch) : turnBy("y", yaw)),
      })),
    },
  });
}

/** Look at the written interval, including only its incoming side at an end. */
function planted(read: playSupport.IRead, side: Side, second: number, before = false): boolean {
  return read.motion.relations.some(({ statement, interval: { start, end } }) =>
    statement.path.at(-1)?.startsWith(side) && (before ? start < second && second <= end : start <= second && second < end));
}

/** Whether the finished movement tells that a statement is not met. */
function isMissed({ checked }: playSupport.IResult, id: string): boolean {
  return checked.violations.some(({ of }) => of.type === "statement" && of.statement.path.at(-1) === id);
}

/** Whether the finished movement tells that a contact of a side is not met at some time of it. */
function isContactMissed({ checked }: playSupport.IResult, side: Side): boolean {
  return checked.violations.some(({ of }) => of.type === "statement" && String(of.statement.path.at(-1)).startsWith(side));
}

/** Compare the guide, solve and join at the two actual ends of the first failed piece. */
function jointHistory(read: playSupport.IResult): string[] {
  if (!read.joins.length) return [];
  const { motion, checked } = read;
  const body = motion.bodies[0]!;
  const range = checked.violations.find(({ of }) => of.type === "limit" && of.field === "range");
  const part = range?.of.type === "limit" ? range.of.part : undefined;
  const axis = body.rig.coordinates.findIndex(({ of, axis }) =>
    part === of || part === of + "." + axis);
  const times = new Set<number>();
  if (range && axis >= 0) {
    const curve = motion.curves[body.coordinates[axis]!];
    if (curve) {
      const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, range.worst, "right", curve.repeats?.count);
      times.add(AutoMovieGeometryCubicPieceOperations.curveKnotSecond(curve.times, spot.piece, spot.pass));
      times.add(AutoMovieGeometryCubicPieceOperations.curveKnotSecond(curve.times, spot.piece + 1, spot.pass));
    }
  }
  for (const { interval, of } of checked.violations) {
    if (of.type !== "statement" || !sides.some((side) => String(of.statement.path.at(-1)).startsWith(side))) continue;
    const first = new Set(read.joins.flatMap(({ knots }) => knots.map(({ second }) => second)));
    for (const second of [...first].filter((at) => at >= interval.start).sort((a, b) => a - b).slice(0, 2))
      times.add(second);
    break;
  }
  if (times.size === 0)
    for (const { interval, statement } of motion.relations)
      if (String(statement.path.at(-1)).startsWith("right")) {
        times.add(interval.start);
        times.add(interval.end);
      }
  // A singular rate at release can contaminate a much earlier subspan.
  // Keep its first inputs even if the worst range miss is elsewhere.
  const bend = read.solves.find(({ unit }) => unit.includes("/bend/left/")) ??
    read.solves.find(({ unit }) => unit.includes("/bend/"));
  if (bend?.at !== undefined && bend.at !== null) times.add(bend.at);
  const pitches = body.rig.coordinates.flatMap(({ of, axis }, i) =>
    axis === "x" && sides.some((side) => of.startsWith(side)) ? [i] : []);
  const snapshot = (pose?: IAutoMovieResolvedPose | null) => {
    const one = pose?.bodies.find(({ body }) => body === 0);
    return one && {
      pelvis: one.root.position, velocity: one.velocity?.linear,
      pitches: pitches.map((i) => [one.values[i], one.rates?.[i]]),
    };
  };
  const solves = read.solves.filter(({ at, second }) => times.has(at ?? second))
    .map(({ unit, at, second, side, near, active, solved }) =>
      ({ unit, at, second, side, active, near: snapshot(near), result: snapshot(solved.pose), yields: solved.yields }));
  const joins = new Set(read.joins.flatMap(({ coordinates, knots }) => knots
    .filter(({ second }) => times.has(second))
    .map(({ second, before, after }) => JSON.stringify({
      second, coordinates, before: snapshot(before), after: snapshot(after),
    }))));
  const release = bend?.at ?? undefined;
  const contact = release === undefined ? [] : sides.map((side) => ({
    side, release,
    frames: (["left", "right"] as const).map((edge) => {
      const at = read.at(release, edge);
      return {
        edge, root: at("pelvis").velocity, sole: at(side + "Sole").velocity,
        heel: at(side + "Heel").at.position, toe: at(side + "Toe").at.position,
      };
    }),
  }));
  return [JSON.stringify({ part, times: [...times], solves, contact }), ...joins];
}

/** What a movement tells of its own misses. */
function tellMissed(read: playSupport.IResult): string[] {
  const { checked, held, findings, solves } = read;
  const first = solves.find(({ solved }) => solved.answers.some(({ outcome }) => outcome.type !== "met"));
  const range = checked.violations.find(({ of }) => of.type === "limit" && of.field === "range");
  const joint = range?.of.type === "limit" ? range.of.part : undefined;
  const leg = sides.find((side) => joint?.startsWith(side));
  return [...new Set([
    ...jointHistory(read),
    ...(range && leg ? [landingTrace(read, leg, range.worst, false)] : []),
    ...sides.flatMap((side) => {
      const missed = checked.violations.filter(({ of }) => of.type === "statement" && String(of.statement.path.at(-1)).startsWith(side))
        .sort((a, b) => a.interval.start - b.interval.start)[0];
      return missed ? [...new Set([missed.interval.start, missed.worst])].map((second) =>
        landingTrace(read, side, second, false)) : [];
    }),
    ...(first ? [JSON.stringify({ unit: first.unit, body: first.solved.pose.bodies[0], answers: first.solved.answers })] : []),
    ...checked.violations.map(({ of, interval: { start, end }, worst, remains }) =>
      `told ${JSON.stringify(of)} from ${start} to ${end}, worst at ${worst}: ${remains.value} ${remains.unit}`),
    ...findings.map(({ kind, reason }) => `found ${kind}: ${reason}`),
    ...held.map((one) => `held ${JSON.stringify(one)}`),
    ...solves.map(({ unit, solved: { pose, answers, stopped, rounds } }) => {
      const missed = new Set(answers.filter(({ outcome }) => outcome.type !== "met").map(({ statement }) => statement));
      return `solved ${unit}: ${stopped} after ${rounds}, root ${JSON.stringify(pose.bodies[0]!.root.position)}, `
        + `misses of statements ${[...missed].join(" ")}`;
    }),
  ])];
}

/** Record all independent observations even when the first one is out of range. */
function inspect() {
  const misses: string[] = [];
  const check = (ok: boolean, message: string): void => { if (!ok) misses.push(message); };
  const at = (actual: number, expected: number, label: string, tolerance = rounding): void =>
    check(nclose(actual, expected, tolerance), `${label} got ${actual} expected ${expected} within ${tolerance}`);
  const point = (actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string, tolerance = rounding): void =>
    check(vclose(actual, expected, tolerance), `${label} got ${JSON.stringify(actual)} expected ${JSON.stringify(expected)} within ${tolerance}`);
  /** What a contact of a whole sole states: its place, and a level foot that points along +Z. */
  const level = (sample: playSupport.ISample, side: Side, place: IAutoMovieVector3, label: string): void => {
    point(sample(side + "Sole").at.position, place, side + " sole " + label, allowed);
    at(AutoMovieGeometryQuaternion.angle(sample(side + "Foot").at.rotation, TRIAL_ORIGIN.rotation), 0, side + " turn " + label, allowedTurn);
  };
  const played: playSupport.IResult[] = [];
  /** Play one of several movements of a case, and keep it for the message of a failure. */
  const play = (props: playSupport.IProps): playSupport.IResult => {
    const read = playSupport(props);
    played.push(read);
    return read;
  };
  /** A failure also names what the movement itself tells, so an untold miss differs from a told one. */
  const done = (...reads: readonly playSupport.IResult[]): void =>
    assert.deepEqual(misses.length === 0 ? [] : [...misses, ...[...played, ...reads].flatMap(tellMissed)], []);
  return { check, at, point, level, play, done };
}

function centre(sample: playSupport.ISample): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(sample("hipMass").at.position, 4 / 7), AutoMovieGeometryVector3.scale(sample("topMass").at.position, 3 / 7));
}

/** A second-order incoming difference of the actual sole, including the rotating ankle offset. */
function incoming(read: playSupport.IRead, side: Side, second: number): IAutoMovieVector3 {
  const h = 1e-5;
  const sole = (k: number) => read.at(second - k * h, "left")(side + "Sole").at.position;
  const a = sole(0);
  const b = sole(1);
  const c = sole(2);
  return AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(a, b), 3), AutoMovieGeometryVector3.subtract(b, c)), 1 / (2 * h));
}

/** Compare both sides of a contact with the actual approach of the sole. */
function landingTrace(read: playSupport.IRead, side: Side, second: number, approach = true): string {
  const frames = (["left", "right"] as const).map((edge) => {
    const at = read.at(second, edge);
    const sole = at(side + "Sole");
    const body = read.motion.bodies[0]!;
    const joints = body.rig.coordinates.flatMap(({ of, axis }, index) => {
      if (![side + "Thigh", side + "Shank", side + "Foot"].includes(of)) return [];
      const curve = read.motion.curves[body.coordinates[index]!];
      if (!curve) return [{ of, axis, value: body.still[index]! }];
      const { times, coefficients, repeats } = curve;
      const { piece, pass, seconds, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, second, edge, repeats?.count);
      const offset = 4 * piece * curve.width;
      const duration = times[piece + 1]! - times[piece]!;
      const rise = pass * (repeats?.rise[0] ?? 0);
      return [{
        of, axis, start: AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece, pass), end: AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece + 1, pass),
        from: [coefficients[offset]! + rise, coefficients[offset + 1]],
        to: [AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, offset, duration) + rise, AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, duration)],
        value: AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, offset, seconds) + rise,
        rate: outside ? 0 : AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, seconds),
        acceleration: outside ? 0 : AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, offset, seconds),
      }];
    });
    return { edge, sole: sole.at.position, speed: sole.velocity.linear, root: at("pelvis").velocity.linear,
      ankle: at(side + "Foot").velocity, joints };
  });
  return JSON.stringify({ side, second, frames, incoming: approach ? incoming(read, side, second) : undefined });
}

function speeds(motion: IAutoMovieStagedMotion, start: number, end: number) {
  const bounds = acceptStaged(AutoMovieKinematicsMotionBounding.bound({ motion, links: true, bodies: Int32Array.of(0), interval: { start, end } }));
  return (link: string): number => {
    const index = motion.bodies[0]!.rig.links.findIndex(({ id }) => id === link);
    assert.ok(index >= 0, link);
    const bound = bounds.find((one) => one.link === index);
    assert.ok(bound, link);
    return bound.speed;
  };
}

function hop(twice: boolean, lift = false): playSupport.IResult {
  const end = twice ? 5 : 6;
  const down = (time: number) => posture(time, 0, 90, 90, true);
  return playSupport({
    observeJoints: twice,
    times: [3, 3.25, 3.5, 3.75, 4, ...(twice ? [4.25, 4.75] : [])], end,
    rig: { top: 0, lower: 1, bounds: true },
    statements: [
      ...both(2, 3.25),
      // Straight legs over level soles reach their height only with the pelvis over the ankles.
      ...(twice ? [...both(3.75, 4.25), ...both(4.75, 5)] : [
        ...both(3.75, 6, 0.25, 0.125),
        goalOnPlace("stands", when(3.25), pair(), xyz(0, 1, 0)), goalOnPlace("lands", when(3.75), pair(), xyz(0, 1.125, 0.25)),
      ]),
      legKeys(
        down(3), posture(3.25), ...(lift ? [posture(3.5, 0, 90, 90)] : []), posture(3.75), down(4),
        ...(twice ? [posture(4.25), posture(4.75), down(5)] : [posture(6)]),
      ),
    ],
  });
}

test("a raised landing gives the arriving sole its own world velocity", () => {
  const report = inspect();
  const plain = hop(false);
  const lifted = hop(false, true);
  const pelvis = (second: number) => plain.at(second, "left")("pelvis");
  // The two ends of the flight are solved, so each is known to the distance that the staging allows.
  const [leaves, mid, lands] = [pelvis(3.25), pelvis(3.5), pelvis(3.75)];
  const allowedSpeed = (2 * allowed) / 0.5;
  report.at(leaves.at.position.y, 1, "takeoff height", allowed);
  report.point(lands.at.position, xyz(0, 1.125, 0.25), "landing", allowed);
  // Between them gravity alone leads the body, and that is exact.
  const rises = (lands.at.position.y - leaves.at.position.y) / 0.5;
  report.at(mid.at.position.y, (leaves.at.position.y + lands.at.position.y) / 2 + gravity / 32, "midpoint height");
  report.at(mid.velocity.linear.y, rises, "midpoint speed");
  report.at(pelvis(3.5 + rises / gravity).velocity.linear.y, 0, "vertex speed");
  for (const side of sides) report.check(!planted(plain, side, 3.5), side + " bearing midair");
  const early = pelvis(3.375);
  const late = pelvis(3.625);
  report.at(early.velocity.linear.z, late.velocity.linear.z, "constant horizontal speed");
  report.at(late.at.position.z - early.at.position.z, mid.velocity.linear.z * 0.25, "horizontal travel");
  for (const second of [3.375, 3.5, 3.625]) {
    const keyed = lifted.at(second, "left")("pelvis");
    report.point(keyed.at.position, pelvis(second).at.position, "extra pose location " + second, allowed);
    report.point(keyed.velocity.linear, pelvis(second).velocity.linear, "extra pose speed " + second, allowedSpeed);
  }
  report.at(lands.velocity.linear.y, rises - gravity / 4, "landing speed");
  report.point(pelvis(6).at.position, xyz(0, 1.125, 0.25), "recovery", allowed);
  const bound = speeds(plain.motion, 3.5, 3.75);
  for (const side of sides) {
    const foot = plain.at(3.75, "left")(side + "Sole");
    const velocity = foot.velocity.linear;
    report.check(planted(plain, side, 3.75), side + " unplanted on landing");
    report.point(foot.at.position, xyz(lateral(side), 0.125, 0.25), side + " sole", allowed);
    if (vclose(velocity, pelvis(3.75).velocity.linear, rounding))
      report.check(false, side + " copied root velocity " + landingTrace(plain, side, 3.75));
    report.point(velocity, incoming(plain, side, 3.75), side + " incoming sole velocity", 1e-6);
    report.check(bound(side + "Foot") >= AutoMovieGeometryVector3.length(velocity), side + " insufficient speed bound");
  }
  const prefix = plain.read(3.5);
  report.point(prefix.at(3.5, "left")("pelvis").at.position, mid.at.position, "short horizon");
  report.check(prefix.motion.relations.every(({ interval }) => interval.end <= 3.25), "future contact in prefix");
  const outside = AutoMovieKinematicsMotionBounding.bound({ motion: prefix.motion, links: true, bodies: null, interval: { start: 3.25, end: 3.75 } });
  report.check(!outside.success && outside.errors.some((error) => error.kind === "range"), "missing bound range finding");
  const impact = plain.read(3.75);
  // A motion includes its last second as a left limit, and a contact that begins there lies behind it.
  report.at(impact.motion.relations.filter(({ interval }) => interval.start === 3.75).length,
    0, "contacts beginning at the horizon");
  report.done(plain, lifted);
});

test("successive hops preserve four arrivals and every planted sole point between them", () => {
  const read = hop(true);
  const report = inspect();
  report.check(!read.checked.violations.some(({ of }) => of.type === "limit" && of.field === "range"),
    "a joint leaves its range during successive hops");
  const arrivals = read.motion.relations.map(({ interval }) => interval.start).filter((start) => start > 2);
  report.at(arrivals.length, 4, "arrivals");
  for (const [leaves, apex, lands] of [[3.25, 3.5, 3.75], [4.25, 4.5, 4.75]] as const) {
    report.at(arrivals.filter((second) => second === lands).length, 2, "landings " + lands);
    report.at(read.at(apex)("pelvis").at.position.y - 1, gravity / 32, "apex height " + apex);
    report.at(read.at(apex)("pelvis").velocity.linear.y, 0, "apex speed " + apex);
    report.at(read.at(lands, "left")("pelvis").velocity.linear.y, -gravity / 4, "incoming speed " + lands);
    for (const side of sides) {
      report.check(planted(read, side, leaves, true) && !planted(read, side, leaves)
        && !planted(read, side, lands, true) && planted(read, side, lands), side + " flight " + leaves);
      report.point(read.at(lands, "left")(side + "Sole").velocity.linear,
        incoming(read, side, lands), side + " at " + lands, 1e-6);
    }
  }
  for (const side of sides) {
    const reference = read.at(3.75);
    for (const second of [3.9, 4, 4.1, 4.25]) {
      const sample = read.at(second, "left");
      report.check(planted(read, side, second, true), side + " not planted at " + second);
      for (const site of ["Heel", "Sole", "Toe"]) {
        const actual = sample(side + site).at.position;
        const expected = reference(side + site).at.position;
        const detail = vclose(actual, expected, allowed) ? "" : landingTrace(read, side, second);
        report.point(actual, expected, side + site + " at " + second + " " + detail, allowed);
      }
    }
  }
  for (const side of sides) report.check(!isContactMissed(read, side), side + " slips or lifts under a contact");
  const duringFirst = speeds(read.motion, 3.25, 3.75);
  const between = speeds(read.motion, 3.75, 4.25);
  const duringLast = speeds(read.motion, 4.25, 4.75);
  const all = speeds(read.motion, 3.25, 4.75);
  for (const name of ["leftFoot", "leftToes", "rightFoot", "rightToes"]) {
    report.check(duringFirst(name) >= gravity / 4 && duringLast(name) >= gravity / 4, name + " flight bound");
    // The bound sums what each joint gives, so it does not know that a folding leg keeps its foot still.
    report.at(all(name), Math.max(duringFirst(name), between(name), duringLast(name)), name + " union", 0);
  }
  report.done(read);
});

test("a deep squat keeps the capture point above both feet at the two posture keys", () => {
  const report = inspect();
  for (const legacy of [false, true]) {
    const read = report.play({
      times: [3, 4],
      rig: legacy ? { hipAhead: -0.06, heel: -0.04, toe: 0.16 } : {},
      statements: [
        ...both(2, 6),
        // The bent legs cannot stand under the stated root, so the base lets the root sink.
        // A sole is level where pitch - hip + knee - ankle is 0. A pitch of 16 then has the mass 35 mm ahead of the heels.
        { ...rootKeys([2, xyz(0, 1, 0)], [3, xyz(0, 1, 0), 16], [4, xyz(0, 1, 0)]), correction: { root: true } },
        legKeys(posture(2, 0, 0, 0, true), posture(3, 95, 105, 26), posture(4, 0, 0, 0, true)),
      ],
    });
    for (const side of sides) report.at(read.at(3)(side + "Sole").at.position.y, 0, side + " sole under load", 0.001);
    if (legacy) continue;
    const h = 1e-5;
    for (const second of [2.5, 3, 3.5, 4]) {
      for (const side of sides) report.level(read.at(second), side, xyz(lateral(side), 0, 0), "at " + second);
      if (second !== 3 && second !== 4) continue;
      const mass = centre(read.at(second));
      const speed = (centre(read.at(second + h)).z - centre(read.at(second - h)).z) / (2 * h);
      const capture = mass.z + speed * Math.sqrt(mass.y / gravity);
      report.check(capture >= -0.125 - 1e-4 && capture <= 0.2 + 1e-4, `capture ${capture} at ${second}`);
    }
    report.check(read.at(3)("pelvis").at.position.y < 0.8, "insufficient drop");
  }
  report.done();
});

test("a single bearing holds the mass above the sole until the other returns to its entry frame", () => {
  const report = inspect();
  for (const rig of [{}, { heel: -0.04, toe: 0.16 }]) {
    const read = report.play({
      times: [3, 3.25, 4], rig,
      statements: [
        pin("left", 2, 6), pin("right", 2, 3),
        pin("right", 4, 6, origin, "Sole", {
          type: "held", at: when(2), frame: offsetFrom(pair("rightSole"), origin, turnBy("z", 180)),
        }),
        legKeys(posture(3), posture(3.25, 45, 70, 0, false, "right"), posture(4), posture(6)),
      ],
    });
    // The sole reaches 0.05 m to each side of its middle, and nothing asks for the middle itself.
    for (const second of [3, 3.25, 3.5, 3.75, 4])
      report.at(centre(read.at(second)).x, 0.125, "lateral mass at " + second, 0.05);
    report.at(read.at(4)("rightSole").at.position.y, 0, "returning sole", 0.001);
  }
  report.done();
});

test("a lowered stance takes the pitch and lift about the pelvis with fixed ankles", () => {
  const home = xyz(0, 1, 0);
  const low = xyz(0, 1 - 0.035 * 2, 0);
  const read = playSupport({
    times: [3, 3.25, 4],
    statements: [...both(2, 6), rootKeys([2, home], [3, low, 12], [3.25, low, 12], [4, home])],
  });
  const report = inspect();
  for (const second of [3, 3.25]) {
    const sample = read.at(second);
    report.point(sample("pelvis").at.position, xyz(0, 0.93, 0), "pelvis " + second);
    for (const side of sides) report.level(sample, side, xyz(lateral(side), 0, 0), "at " + second);
  }
  report.point(read.at(4)("pelvis").at.position, home, "recovery");
  report.done(read);
});

test("both legs can reach their pins all the way back from the pitched stance", () => {
  const home = xyz(0, 1, 0);
  const read = playSupport({
    times: [3, 4],
    statements: [...both(2, 6), rootKeys([2, home], [3, xyz(0, 1 - 0.02 * 2, 0), 20], [4, home])],
  });
  const report = inspect();
  for (const second of [3, 3.25, 3.5, 3.75, 4]) {
    const sample = read.at(second);
    for (const side of sides) {
      const ankle = xyz(lateral(side), 0.125, 0);
      const reach = AutoMovieGeometryVector3.distance(sample(side + "Thigh").at.position, ankle);
      report.check(reach <= 0.875 + rounding, `${side} needs ${reach} at ${second}`);
      report.level(sample, side, xyz(lateral(side), 0, 0), "at " + second);
    }
  }
  report.done(read);
});

test("a widening stance lowers the pelvis enough for both legs", () => {
  const read = playSupport({
    times: [3, 3.25, 4],
    statements: [
      pin("right", 2, 6), pin("left", 2, 3), pin("left", 3.25, 4, xyz(0.35, 0, 0.35)),
      goalOnPlace("return", when(6), pair("leftSole"), xyz(0.125, 0, 0)),
      legKeys(posture(3.25, 0, 0, 0, true), posture(4, 0, 0, 0, true), posture(6, 0, 0, 0, true)),
    ],
  });
  const report = inspect();
  const sample = read.at(3.25);
  const hip = sample("pelvis").at.position;
  report.check(hip.y < 1, "pelvis stayed high");
  // Nothing states the middle between the feet. Two legs that both reach their foot leave the pelvis between them.
  // It may stand right over the right foot, and the staging places it there to its tolerance.
  report.check(hip.x >= -0.125 && hip.x <= 0.35, "pelvis across at " + hip.x);
  report.check(hip.z >= -allowed && hip.z <= 0.35, "pelvis ahead at " + hip.z);
  for (const side of sides) {
    const target = side === "left" ? xyz(0.35, 0.125, 0.35) : xyz(-0.125, 0.125, 0);
    const reach = AutoMovieGeometryVector3.distance(sample(side + "Thigh").at.position, target);
    report.check(reach <= 0.875 + allowed, `${side} needs ${reach}`);
    report.point(sample(side + "Foot").at.position, target, side + " ankle", allowed + 0.125 * allowedTurn);
  }
  report.done(read);
});

test("a change of support inherits the ongoing turn between the two stated attitudes", () => {
  const home = xyz(0, 1, 0);
  const read = playSupport({
    times: [3, 3.25, 4],
    statements: [
      pin("right", 2, 6), pin("left", 2, 3), pin("left", 3.25, 4, xyz(0.125, 0, 0.25)),
      goalOnPlace("return", when(6), pair("leftSole"), xyz(0.125, 0, 0)),
      rootKeys([2, home], [3.25, home, 0, 20], [4, home, 0, 20], [6, home]),
    ],
  });
  const report = inspect();
  report.check(AutoMovieGeometryQuaternion.angle(read.at(3)("pelvis").at.rotation, TRIAL_ORIGIN.rotation) > 0, "turn missing at the release");
  const angle = AutoMovieGeometryQuaternion.angle(read.at(3.25)("pelvis").at.rotation, turnBy("y", 20));
  report.check(angle < 1e-6, "error at the first stated yaw " + angle);
  report.done();
});

test("the standing entry pitch is measured from level only once", () => {
  const home = xyz(0, 1, 0);
  const pitch = turnBy("x", 35);
  const read = playSupport({
    times: [3], entry: { place: place(home, pitch), values: posture(2, 35).values },
    statements: [
      ...both(2, 6),
      rootKeys([2, home, 35], [3, home, 35], [6, home, 35]),
      legKeys(posture(3, 35, 0, 0, true), posture(6, 35, 0, 0, true)),
    ],
  });
  const error = AutoMovieGeometryQuaternion.angle(read.at(3)("pelvis").at.rotation, pitch);
  assert.ok(error < 1e-4, "standing pitch error " + error);
});

test("the entered feet remain pinned through a delayed first stance", () => {
  const read = playSupport({
    times: [3, 3.25],
    statements: [
      pin("left", 2, 3.25), pin("right", 2, 6), legKeys(posture(3, 0, 90, 90), posture(3.25)),
    ],
  });
  const report = inspect();
  report.at(read.motion.relations.length, 2, "entered contacts");
  report.level(read.at(2.5), "left", xyz(0.125, 0, 0), "before the first stance");
  report.check(planted(read, "left", 3.25, true) && !planted(read, "left", 3.25)
    && planted(read, "right", 3.25), "wrong contact at the boundary");
  report.check(read.motion.relations.every(({ interval }) => interval.start === 2), "spurious footfall");
  report.done(read);
});

test("a continuous stance can release and resume with zero lift", () => {
  const read = playSupport({
    times: [3, 3.25, 3.5, 3.75],
    statements: [
      pin("left", 2, 3.25), pin("right", 2, 6), pin("left", 3.75, 6),
      goalOnPlace("level", when(3.5), pair("leftSole"), xyz(0.125, 0, 0)),
    ],
  });
  const report = inspect();
  report.at(read.motion.relations.length, 3, "contacts");
  for (const [i, [start, end]] of [[2, 3.25], [2, 6], [3.75, 6]].entries()) {
    const actual = read.motion.relations[i]?.interval;
    report.check(actual?.start === start && actual?.end === end, "interval " + i);
  }
  report.check(!planted(read, "left", 3.5) && planted(read, "left", 3.75), "wrong release or return");
  report.at(read.at(3.5)("leftSole").at.position.y, 0, "explicit zero lift", allowed);
  report.done(read);
});

test("the back remains against a fixed bench as the trunk turns", () => {
  const target = xyz(2, 0.5, -1);
  const start = xyz(2, 0.625, -0.5);
  const rotation = turnBy("x", -90);
  const read = playSupport({
    times: [], entry: { place: place(start, rotation) },
    statements: [
      { type: "relation", id: "backrest", a: offsetFrom(TRIAL_WORLD, target, rotation), b: pair("back"),
        meet: "frames", during: during(2, 6) },
      // The back cannot stay where it is under the stated root, so the base lets the root go.
      { ...rootKeys([2, start, -90], [6, start, -60]), correction: { root: true } },
      { type: "keys", id: "curl", body: "pair", pace: { type: "keyed" },
        keys: [2, 6].map((time) => ({ at: when(time), values: [{ of: "spine", axis: "x", value: time === 2 ? 0 : -30 }] })) },
    ],
  });
  const report = inspect();
  for (const time of [6, 4, 2, 3, 4]) report.point(read.at(time)("back").at.position, target, "back at " + time, allowed);
  // The back keeps its turn and the spine gives -30 degrees of it, so the pelvis turns to the rest.
  report.at(AutoMovieGeometryQuaternion.angle(read.at(6)("pelvis").at.rotation, turnBy("x", -60)), 0, "turn of the trunk", allowedTurn);
  report.done();
});

test("a seated rise and both scoots keep each foot over its original place", () => {
  const report = inspect();
  const seat = (from: number, to: number, x = 0) =>
    meetAt("seat" + when(from).id, during(from, to), offsetFrom(TRIAL_WORLD, xyz(x, 0.5, -0.28)), pair("seat"));
  const seated = xyz(0, 0.625, -0.28);
  const sat = report.play({ times: [3], statements: [...both(2, 6), seat(3, 6)] });
  // The seat is 0.125 m below the pelvis, and a leg is 0.875 m long.
  report.point(sat.at(6, "left")("pelvis").at.position, seated, "pelvis at the front of the seat", allowed + 0.125 * allowedTurn);
  for (const z of [0, 0.375 - 0.28]) {
    const entry = { place: place(seated), values: posture(2, 90, 90).values };
    const stood = report.play({
      times: [3, 4], entry,
      // Straight legs over level soles reach their height only with the pelvis over the ankles.
      statements: [...both(2, 6, z), seat(2, 3), legKeys(posture(4), posture(6)), goalOnPlace("stands", when(4), pair(), xyz(0, 1, z))],
    });
    const before = stood.at(3, "left");
    report.point(stood.at(4)("pelvis").at.position, xyz(0, 1, z), "stood", allowed + 0.875 * allowedTurn);
    report.point(stood.at(3)("pelvis").at.position, before("pelvis").at.position, "released");
    report.check(stood.motion.relations.some(({ statement, interval }) =>
      statement.path.at(-1)?.startsWith("seat") && interval.end === 3), "seat still holds");
    // Three sevenths of the mass lean 0.25 m ahead of the seat at most, which is still 48 mm behind the nearer heels, and no push is stated.
    report.check(stood.checked.violations.some(({ of }) => of.type === "limit" && of.field === "support"), "an untold fall at the release");
    for (const second of [2, 2.5, 3, 3.5, 4, 6])
      report.level(stood.at(second, second === 2 ? "right" : "left"), "left", xyz(0.125, 0, z), "in the rise at " + second);
    // Nothing but the soles bears the body while the seat is clear, so they stand below the hips.
    const tucked = z - 0.3;
    for (const offset of [0.05, -0.05]) {
      const moved = report.play({
        times: [3, 3.5, 4], entry: { place: place(seated), values: posture(2, 70, 112, 42).values },
        statements: [
          ...both(2, 6, tucked), seat(2, 3), seat(4, 6, offset),
          goalOnPlace("clear", when(3.5), pair("seat"), xyz(offset / 2, 0.55, -0.28)),
        ],
      });
      const holds = moved.motion.relations.filter(({ statement }) => statement.path.at(-1)?.startsWith("seat"));
      report.check(holds.length === 2 && holds[0]!.interval.start === 2 && holds[0]!.interval.end === 3
        && holds[1]!.interval.start === 4 && holds[1]!.interval.end === 6, "seat intervals");
      for (const second of [4, 3, 3.5, 6, 2]) {
        const sample = moved.at(second);
        const seatPoint = sample("seat").at.position;
        if (second === 3.5) {
          report.point(seatPoint, xyz(offset / 2, 0.55, -0.28), "scoot midpoint", allowed);
        } else report.point(seatPoint, xyz(second <= 3 ? 0 : offset, 0.5, -0.28), "scoot " + second, allowed);
        report.level(sample, "left", xyz(0.125, 0, tucked), "in the scoot at " + second);
      }
    }
  }
  report.done();
});

test("the support frame retains its measured socket across seeks and a shorter horizon", () => {
  const line: IAutoMovieRig = { type: "rig", id: "line", links: [{ id: "bar", mass: null, solids: [] }], joints: [] };
  const read = playSupport({
    times: [3, 3.375, 3.75],
    entry: { place: place(xyz(2, 1, 0)) },
    extra: [placeBody("line", line, { place: place(xyz(2, 0, 0)) }, true)],
    statements: [
      pin("left", 2, 3, xyz(0.125, 0, 0), "Sole", onBody("line")),
      pin("right", 2, 6, xyz(-0.125, 0, 0), "Sole", onBody("line")),
      pin("left", 3.75, 6, xyz(0.125, 0, 0.625), "Ball", onBody("line")),
      goalOnPlace("clear", when(3.375), pair("leftSole"), xyz(2.125, 0.1, 0.25)),
    ],
  });
  const work = read.work();
  const report = inspect();
  report.point(read.at(3.75)("leftBall").at.position, xyz(2.125, 0, 0.625), "translated contact", allowed);
  report.check(planted(read, "left", 3.75) && !planted(read, "left", 3.75, true), "landing side");
  for (const second of [3.25, 3.375, 2, 3.375]) {
    report.check(planted(read, "right", second), "stance missing at " + second);
    report.level(read.at(second), "right", xyz(1.875, 0, 0), "in the stance at " + second);
  }
  // The goal asks for a place of the sole and leaves the turn of the foot open.
  report.point(read.at(3.375)("leftSole").at.position, xyz(2.125, 0.1, 0.25), "swing midpoint", allowed);
  // Nothing states where the pelvis ends. Its mass stays over the two feet, 0.1 m wide and from heel to toe.
  const mass = centre(read.at(6));
  report.check(mass.x >= 1.825 && mass.x <= 2.175 && mass.z >= -0.125 && mass.z <= 0.7, "mass beside the feet at " + JSON.stringify(mass));
  const left = read.motion.relations.filter(({ statement }) => statement.path.at(-1)?.startsWith("left"));
  report.check(left.length === 2 && left[0]!.interval.start === 2 && left[0]!.interval.end === 3
    && left[1]!.interval.start === 3.75 && left[1]!.interval.end === 6, "left gap");
  report.at(read.work(), work, "prepared work", 0);
  const prefix = read.read(3.375);
  report.check(prefix.motion.relations.every(({ interval }) => interval.end <= 3.375 && interval.start === 2), "future landing");
  report.point(prefix.at(3.375, "left")("pelvis").at.position, read.at(3.375, "left")("pelvis").at.position, "prefix");
  report.done(read);
});

test("a held aid transfers while an entered sole keeps its orientation", () => {
  const aid: IAutoMovieRig = {
    // An even stick of half a kilogram and one metre.
    type: "rig", id: "aid", links: [{ id: "stick", solids: [], mass: { mass: 0.5, centre: xyz(0, 0.5, 0), moments: xyz(1 / 24, 1e-4, 1 / 24), products: origin } }], joints: [],
    sites: [
      { id: "tip", on: { type: "link", id: "stick", frame: place(origin, turnBy("z", 180)) }, surface: { type: "point" } },
      { id: "grip", on: { type: "link", id: "stick", frame: place(xyz(0, 1, 0)) }, surface: { type: "point" } },
    ],
  };
  const read = playSupport({
    times: [3, 3.125, 3.25, 3.5, 3.75], rig: { rounded: true },
    // Before 2 s nothing bears the stick, so it begins with its contact.
    extra: [{ ...placeBody("aid", aid, { place: place(xyz(-0.25, 0, 0)) }), exists: spanOf(when(2)) }],
    statements: [
      pin("left", 2, 3.25), pin("right", 2, 6), pin("left", 3.75, 6, xyz(0.125, 0, 0.25)),
      goalOnPlace("step", when(3.5), pair("leftSole"), xyz(0.125, 0.0625, 0.125)),
      { ...meetAt("first", during(2, 3), offsetFrom(TRIAL_WORLD, xyz(-0.25, 0, 0)), onBody("aid", "tip")), friction: 0.8 },
      { ...meetAt("second", during(3.25, 6), offsetFrom(TRIAL_WORLD, xyz(-0.25, 0, 0)), onBody("aid", "tip")), friction: 0.8 },
      goalOnPlace("raise", when(3.125), onBody("aid", "tip"), xyz(-0.25, 0.125, 0)),
      { type: "relation", id: "grasp", during: during(3, 6), meet: "frames",
        // The grip is 1 m above the tip. Held above the hips it leaves both legs room to step and to raise the tip.
        a: offsetFrom(pair(), xyz(-0.25, 0.2, 0)), b: onBody("aid", "grip"), hold: { turnX: { type: "open" } } },
    ],
  });
  const count = read.work();
  const report = inspect();
  for (const second of [6, 3.5, 3.25, 3.75, 3.5, 2.75, 4.1, 2]) {
    // On its way the goal asks for a place of the sole and leaves the turn of the foot open.
    if (second === 3.5) report.point(read.at(second)("leftSole").at.position, xyz(0.125, 0.0625, 0.125), "transfer", allowed);
    else report.level(read.at(second), "left", xyz(0.125, 0, second <= 3.25 ? 0 : 0.25), "at " + second);
  }
  report.at(read.work(), count, "repeated work", 0);
  report.done(read);
});

function under(sample: playSupport.ISample, side: Side, z: number): IAutoMovieVector3 {
  const at = sample(side + "Foot").at;
  return AutoMovieGeometryVector3.add(at.position, AutoMovieGeometryQuaternion.rotateVector(at.rotation, xyz(0, -0.125, z)));
}

function swing(id: string, side: Side, time: number, y: number, z: number, x = lateral(side)) {
  return goalOnPlace(id, when(time), pair(side + "Sole"), xyz(x, y, z));
}

/** A swing through a place with a level foot. */
function levelSwing(id: string, side: Side, time: number, y: number, z: number, x = lateral(side)): IAutoMovieStagingStatement {
  return {
    type: "goal", id, when: { type: "moment", at: when(time) },
    aim: { type: "frame", in: offsetFrom(TRIAL_WORLD, xyz(x, y, z)), frame: facingInto(pair(side + "Sole")) },
  };
}

test("a floor step lifts before advancing and completes the transfer before landing", () => {
  const report = inspect();
  const read = playSupport({
    times: [2.25, 4, 5.75],
    statements: [
      pin("right", 2, 6), pin("left", 2, 2.25), pin("left", 5.75, 6, xyz(0.125, 0, 0.3)),
      swing("over", "left", 4, 0.04, 0.15),
    ],
  });
  for (const [second, z] of [[5.75, 0.3], [2.25, 0], [6, 0.3], [2, 0]] as const)
    report.level(read.at(second), "left", xyz(0.125, 0, z), "at " + second);
  // On its way the goal asks for a place of the sole and leaves the turn of the foot open.
  report.point(read.at(4)("leftSole").at.position, xyz(0.125, 0.04, 0.15), "clearance", allowed);
  const rolled = playSupport({
    times: [3, 4.5],
    statements: [
      pin("right", 2, 6), pin("left", 2, 3), swing("over", "left", 4.5, 0.04, 0.15),
      goalOnPlace("land", when(6), pair("leftHeel"), xyz(0.125, 0, 0.175)),
    ],
  });
  const leaves = rolled.at(3, "left")("leftBall").at.position;
  report.point(leaves, xyz(0.125, 0, 0.125), "ball", allowed + 0.125 * allowedTurn);
  report.point(rolled.at(3.1)("leftBall").at.position, leaves, "ball just after release", 0.006);
  const passes = rolled.at(4.5)("leftSole").at.position;
  report.check(passes.y > 0.035 && passes.z > 0.05 && passes.z < 0.25, "step never passed the stance");
  report.point(rolled.at(6)("leftHeel").at.position, xyz(0.125, 0, 0.175), "heel", allowed);
  report.done(read, rolled);
});

/** Turn the right foot about a site on the floor. The sole behind it lies on the floor, so the heel only rises. */
function pivot(site: "Toe" | "Ball", from: number, to: number): IAutoMovieStagingRelation {
  return {
    ...pin("right", from, to, xyz(-0.125, 0, site === "Toe" ? 0.2 : 0.125), site),
    hold: { turnX: { type: "bounded", least: 0, most: 90 } },
  };
}

test("a trailing foot turns about the measured toe or ball and returns to the full sole", () => {
  const report = inspect();
  for (const site of ["Toe", "Ball"] as const) {
    const read = report.play({
      times: [2.5, 3, 3.25, 3.625, 4],
      statements: [
        pin("right", 2, 3), pivot(site, 3, 3.25),
        swing("advance", "left", 2.5, 0.04, 0.3), pin("left", 3, 6, xyz(0.125, 0, 0.6)),
        swing("follow", "right", 3.625, 0.04, 0.125), pin("right", 4, 6, xyz(-0.125, 0, 0.25)),
      ],
    });
    for (const second of [site === "Toe" ? 3.25 : 3.24, 3.125, 3]) {
      const sample = read.at(second);
      report.point(sample("right" + site).at.position, xyz(-0.125, 0, site === "Toe" ? 0.2 : 0.125), site + second, allowed);
      if (second > 3) report.check(sample("rightFoot").at.position.y > 0.125, "no heel rise at " + second);
    }
    report.level(read.at(site === "Toe" ? 4 : 5), "right", xyz(-0.125, 0, 0.25), "after the turn about the " + site);
  }
  report.done();
});

test("a long advance bounds pelvis reversal and gives the derivative through the swing", () => {
  const report = inspect();
  for (const site of ["Toe", "Ball"] as const) {
    let braking = Infinity;
    const read = report.play({
      observeMass: (_, { groups }) => {
        braking = Infinity;
        for (const { masses } of groups)
          for (const { centre: { times, coefficients } } of masses)
            for (let i = 0; i + 1 < times.length; ++i) {
              // The portion right before the swing key has a planted left
              // sole. It cannot pull the centre down harder than gravity.
              const at = times[i + 1]!;
              if (at === 1.0875)
                braking = Math.min(braking, AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, 12 * i + 4, at - times[i]!));
            }
      },
      observeJoints: true,
      // A knee that folds to both sides may pass its full length on the way, and the foot then goes through the floor.
      rig: { knee: { least: 0, most: 150 } },
      start: 0.8, end: 1.53, times: [0.875, 0.95, 0.975, 1.0875, 1.2],
      statements: [
        pin("right", 0.8, 0.95), { ...pivot(site, 0.95, 0.975), end: { over: 0, clear: 0.02 } },
        swing("advance", "left", 0.875, 0.04, 0.35), pin("left", 0.95, 1.53, xyz(0.125, 0, 0.7)),
        // The foot leaves the floor upward, goes level over it and comes to it from above.
        levelSwing("follow", "right", 1.0875, 0.04, 0.13),
        { ...pin("right", 1.2, 1.53, xyz(-0.125, 0, 0.26)), begin: { over: 0, clear: 0.02 } },
      ],
    });
    const prepared = read.work();
    report.check(braking < Infinity && braking >= -gravity, `${site} centre brakes at ${braking} m/s²`);
    const root = (second: number) => read.at(second)("pelvis");
    const end = root(site === "Toe" ? 1.2 : 1.53).at.position.z;
    // Nothing states where the pelvis ends. Its mass stays between the rear heel and the front toe.
    const mass = centre(read.at(1.53));
    report.check(mass.z >= 0.26 - 0.125 - allowed && mass.z <= 0.7 + 0.2 + allowed, "mass beside the feet at " + mass.z);
    let previous = root(0.8).at.position.z;
    let last = 0;
    const start = read.at(0.8);
    const initial = centre(start);
    const initialRate = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(start("hipMass").velocity.linear, 4 / 7),
      AutoMovieGeometryVector3.scale(start("topMass").velocity.linear, 3 / 7));
    const free = (t: number) => initial.y + (t - 0.8) * (initialRate.y - gravity * (t - 0.8) / 2);
    const transfer = (["left", "right"] as const).map((edge) => {
      const at = read.at(0.95, edge);
      const mass = centre(at);
      const ankle = at("leftFoot").at.position;
      // Only a compressive ground reaction contributes to the forward
      // impulse. The same friction cone bounds its time integral.
      const ahead = initial.z + 0.15 * initialRate.z + 0.8 * (mass.y - free(0.95));
      return {
        edge, mass, ankle, ahead, free: free(0.95),
        ankleDistance: AutoMovieGeometryMath.hypot(mass.y - ankle.y, mass.z - ankle.z),
        pivot: at("right" + site).velocity.linear,
      };
    });
    for (let k = 20; k <= 30; ++k) {
      const sample = read.at(k / 24);
      const z = sample("pelvis").at.position.z;
      const step = z - previous;
      if (last > 0 && step < 0)
        report.check(Math.min(last, -step) < 0.015, site + " reversal " + JSON.stringify({
          k, previous, z, last, step, mass: centre(sample), pelvis: sample("pelvis").velocity, pivot: sample("right" + site),
        }));
      report.check(z <= end + 0.025, site + " overshoot at " + k + " by " + (z - end));
      for (const local of site === "Toe" ? [-0.08, 0.2] : [-0.125, 0.125]) {
        const y = under(sample, "right", local).y;
        report.check(y >= -allowed - Math.abs(local) * allowedTurn, site + " floor penetration " + JSON.stringify({
          k, y, local, pivot: sample("right" + site), foot: sample("rightFoot"), mass: centre(sample),
          initial, initialRate,
          falling: free(k / 24), transfer,
          rotation: y - sample("right" + site).at.position.y,
        }));
      }
      previous = z;
      last = step;
    }
    const h = 1e-6;
    for (const second of [1.02, 1.0875, 1.15]) {
      const diff = AutoMovieGeometryVector3.subtract(root(second + h).at.position, root(second - h).at.position);
      // The derivative of each cubic is recovered independently on its own
      // side. A central difference alone can hide a jump at a swing key.
      for (const side of ["left", "right"] as const) {
        const step = (side === "left" ? -1 : 1) * h;
        const at = read.at(second, side)("pelvis");
        const delta = (k: number) => AutoMovieGeometryVector3.subtract(root(second + step * k).at.position, at.at.position);
        const slope = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(delta(1), 18), delta(2), -9), delta(3), 2), 1 / (6 * step));
        report.point(at.velocity.linear, slope, site + " " + side + " pelvis speed at " + second, 1e-5);
      }
      report.point(root(second).velocity.linear, AutoMovieGeometryVector3.scale(diff, 1 / (2 * h)), site + " pelvis speed at " + second, 1e-5);
    }
    report.at(read.work(), prepared, site + " extra work during frame and derivative reads", 0);
  }
  report.done();
});

test("a tandem swing clears the standing foot for all forty-nine frames", () => {
  const report = inspect();
  const read = playSupport({
    times: [2.5, 3, 3.5, 4, 4.1, 5, 5.5],
    statements: [
      pin("left", 2, 3), pin("right", 3, 4, xyz(0, 0, 0.3), "Ball"), pin("left", 4, 6, xyz(0, 0, 0.6), "Ball"),
      swing("first", "right", 2.5, 0.04, 0.0875), swing("second", "left", 3.5, 0.04, 0.2375),
      // The foot stays level and to the side until its heel is past the toes of the standing one.
      levelSwing("outward", "right", 4.1, 0.04, 0.175), levelSwing("pass", "right", 5, 0.04, 0.475, -0.25),
      levelSwing("past", "right", 5.5, 0.04, 0.76, -0.2), levelSwing("last", "right", 6, 0, 0.775, 0),
    ],
  });
  const work = read.work();
  let passes = 0;
  for (let frame = 0; frame <= 48; ++frame) {
    const sample = read.at(4 + frame / 24);
    const p = sample("rightFoot").at.position;
    report.check(Math.abs(p.x) >= 0.1 || Math.abs(p.z - 0.475) >= 0.27, "ankles at frame " + frame + " " + JSON.stringify(p));
    const heel = under(sample, "right", -0.135);
    const toe = under(sample, "right", 0.135);
    const beside = Math.min(-heel.x, -toe.x) >= 0.1 - rounding;
    if (beside) ++passes;
    report.check(beside || Math.max(heel.z, toe.z) <= 0.34 || Math.min(heel.z, toe.z) >= 0.61, "overlap at frame " + frame + " " + JSON.stringify({ heel, toe }));
  }
  report.check(passes > 0, "no lateral clearance");
  for (const [second, x, y, z] of [[4, 0, 0, 0.175], [4.1, -0.125, 0.04, 0.175], [5, -0.25, 0.04, 0.475], [6, 0, 0, 0.775]] as const)
    report.level(read.at(second), "right", xyz(x, y, z), "at " + second);
  report.at(read.work(), work, "extra preparation", 0);
  report.done(read);
});

test("a lunge holds on either side until the recovery cue", () => {
  const report = inspect();
  for (const side of sides) {
    const read = report.play({
      times: [2.5, 3, 3.25, 3.75, 4, 4.625],
      statements: [
        pin(side === "left" ? "right" : "left", 2, 6),
        swing("advance", side, 2.5, 0.04, 0.125), pin(side, 3, 3.25, xyz(lateral(side), 0, 0.25)),
        swing("withdraw", side, 4.625, 0.04, 0.125), levelSwing("return", side, 6, 0, 0),
      ],
    });
    report.check(read.motion.relations.some(({ interval }) => interval.start === 3 && interval.end === 3.25), "held duration");
    report.check(planted(read, side, 3.125) && !planted(read, side, 3.75), "recovery cue");
    report.level(read.at(6), side, xyz(lateral(side), 0, 0), "on return");
  }
  report.done();
});

test("a shuffle lands in order and a dragging follower stays on the ground", () => {
  const report = inspect();
  for (const drag of [false, true]) {
    const slide = (time: number): IAutoMovieStagingRelation =>
      ({ ...pin("left", time, time + 1), hold: { x: { type: "open" } } });
    // A horizon at the last landing keeps its incoming side in the reader.
    const read = report.play({
      times: [2.5, 2.75, 3, 4, 4.5, 5, 6], end: 7,
      statements: [
        // Both soles bear until the right one lifts, so the mass can come over the left one before.
        pin("right", 2, 2.5), swing("first", "right", 2.75, 0.04, 0, -0.375), pin("right", 3, 4, xyz(-0.625, 0, 0)),
        swing("next", "right", 4.5, 0.04, 0, -0.875), pin("right", 5, 7, xyz(-1.125, 0, 0)),
        // A sole that bears alone cannot slide, so it is dragged only while the other one bears.
        pin("left", 2, 3), pin("left", 4, 5, xyz(-0.375, 0, 0)), pin("left", 6, 7, xyz(-0.875, 0, 0)),
        ...(drag ? [slide(3), slide(5)] : []),
      ],
    });
    const at = read.at;
    const landings = read.motion.relations.filter(({ interval, statement }) =>
      interval.start > 2 && (!drag || statement.path.at(-1)?.startsWith("right")));
    report.at(landings.length, drag ? 2 : 4, "landing count");
    for (const t of drag ? [3, 5] : [3, 4, 5, 6]) report.check(landings.some(({ interval, statement }) =>
      interval.start === t && statement.path.at(-1)?.startsWith(t % 2 === 0 ? "left" : "right")), "landing " + t);
    if (drag) {
      for (const t of [3, 5]) report.check(planted(read, "left", t + 0.5), "drag after " + t);
      for (const [second, x] of [[3, -0.625], [4, -0.625], [5, -1.125], [6, -1.125]] as const)
        report.level(at(second), "right", xyz(x, 0, 0), "at " + second);
      for (const [second, x] of [[2, 0.125], [4, -0.375], [6, -0.875]] as const)
        report.level(at(second), "left", xyz(x, 0, 0), "dragged at " + second);
      // Between its targets it may be anywhere along the floor and leaves it nowhere.
      for (const second of [2.5, 3, 3.5, 4.5, 5, 5.5])
        report.level(at(second), "left", xyz(at(second)("leftSole").at.position.x, 0, 0), "on the floor at " + second);
    } else {
      for (const second of [6, 2, 4, 6]) {
        const sample = at(second);
        for (const side of sides)
          report.level(sample, side, xyz(lateral(side) + (2 - second) / 4, 0, 0), "at " + second);
      }
      report.check(at(2.75)("rightFoot").at.position.y > 0.125 && planted(read, "left", 2.75), "opening swing");
      report.at(read.read(6).motion.relations.filter(({ interval }) => interval.end === 6).length, 1, "contacts at end");
    }
  }
  report.done();
});

test("only a free swing needs clearance above the plane", () => {
  const report = inspect();
  for (const kind of ["swing", "stay", "slide"]) {
    const read = report.play({
      times: [3, 3.375, 3.75],
      statements: [
        pin("right", 2, 6),
        ...(kind === "swing" ? [
          pin("left", 2, 3), pin("left", 3.75, 6, xyz(0.125, 0, 0.625), "Ball"),
          levelSwing("pass", "left", 3.375, 0.125, 0.25),
        ] : kind === "stay" ? [pin("left", 2, 6)] : [
          { ...pin("left", 2, 6), hold: { z: { type: "open" as const } } }, swing("slide", "left", 3.75, 0, 0.5),
        ]),
      ],
    });
    const sample = read.at(3.375);
    if (kind === "swing") report.level(sample, "left", xyz(0.125, 0.125, 0.25), "over the plane");
    else {
      // A slide leaves the way along the floor open.
      report.level(sample, "left", xyz(0.125, 0, kind === "stay" ? 0 : sample("leftSole").at.position.z), "during " + kind);
      report.check(read.motion.relations.every(({ interval }) => interval.start === 2), "unexpected footfall");
      report.check(planted(read, "left", 3.375), "contact lost during " + kind);
      if (kind === "slide") report.check(sample("leftFoot").at.position.z > 0, "slide stuck");
      else report.at(sample("leftFoot").at.position.z, 0, "planted slide");
    }
  }
  report.done();
});

test("a dip recovers its entry height and a distant simultaneous pin is reported", () => {
  const report = inspect();
  const home = xyz(0, 1, 0);
  const read = playSupport({
    times: [3.75],
    statements: [...both(2, 6), rootKeys([2, home], [3.75, xyz(0, 0.875, 0)], [6, home])],
  });
  report.at(read.at(3.75)("pelvis").at.position.y, 0.875, "dip");
  report.point(read.at(6, "left")("pelvis").at.position, home, "recovery");
  const away = pin("left", 3.75, 6, xyz(0, 0, 10));
  const far = playSupport({
    times: [3, 3.75],
    statements: [pin("left", 2, 3), pin("right", 2, 6), away],
  });
  report.check(isMissed(far, away.id), "ten metres between contacts are not told");
  report.done();
});

test("the static mass fits only the part of the footprint that bears it", () => {
  const report = inspect();
  for (const [z, full, fits] of [
    [0, false, true], [0.0005, false, true], [0.002, false, false],
    [0.125, false, false], [0.125, true, true], [0.25, true, false],
  ] as const) {
    const { reserve } = acceptStaged(AutoMovieKinematicsMassSupport.measure({
      mass: 1, gravity: xyz(0, -gravity, 0), centre: xyz(0, 1, z), acceleration: origin, turning: origin,
      force: origin, moment: origin, tolerance: 0.001, loads: false,
      contacts: sides.map((side, relation) => ({
        relation, normal: xyz(0, 1, 0), friction: 0.8, share: null, force: null, most: null, pull: null, habit: null,
        corners: (full ? [-0.125, 0.125] : [0]).map((forward) => xyz(lateral(side), 0, forward)),
      })),
    }));
    report.check((reserve >= -0.001) === fits, `full ${full} mass at ${z} reserve ${reserve}`);
  }
  for (const ahead of [0, 0.125, -0.1]) {
    const read = report.play({ times: [], rig: { ahead }, statements: both(2, 6) });
    const sample = read.at(3);
    report.point(sample("pelvis").at.position, xyz(0, 1, 0), "standing root " + ahead);
    report.at(centre(sample).z, ahead, "mass over the support " + ahead);
  }
  // A mass that begins beside its support comes over it and rests there. How far inside, nothing states.
  for (const ahead of [0.25, -0.25]) {
    const read = report.play({ times: [], rig: { ahead }, statements: both(2, 6) });
    const falls = read.checked.violations.filter(({ of }) => of.type === "limit" && of.field === "support");
    report.check(falls.some(({ interval }) => interval.start === 2), "a start beside the support went unreported " + ahead);
    const h = 1e-5;
    for (const second of [2.25, 2.5, 2.75, 3, 4, 5]) {
      if (falls.some(({ interval: { start, end } }) => start <= second && second <= end)) continue;
      // Over a sole alone a mass comes to rest only where its capture point lies inside, and at the end it rests.
      const mass = centre(read.at(second));
      const speed = (centre(read.at(second + h)).z - centre(read.at(second - h)).z) / (2 * h);
      const capture = mass.z + speed * Math.sqrt(mass.y / gravity);
      report.check(-0.125 - allowed <= capture && capture <= 0.2 + allowed, `an untold fall at ${second} with the mass at ${ahead}, capture ${capture}`);
    }
    for (const second of [3, 4, 5, 6]) {
      const sample = read.at(second, "left");
      const { y, z } = sample("pelvis").at.position;
      // The ankle is 0.125 m high, and the leg from it to the hip 0.875 m long.
      report.check(y <= 0.125 + Math.sqrt(0.875 * 0.875 - z * z) + allowed, `root ${y} over ${z} beyond the legs at ${second}`);
      for (const side of sides) report.level(sample, side, xyz(lateral(side), 0, 0), `at ${second} with the mass at ${ahead}`);
      report.at(centre(sample).z - z, ahead, "mass before the root at " + second);
    }
    const rests = centre(read.at(6, "left")).z;
    report.check(-0.125 <= rests && rests <= 0.2, `mass ${rests} beside its support at the end`);
  }
  // Nobody can tell whether a body without a stated mass keeps its balance, and that is told.
  const { checked: { untested } } = playSupport({ times: [], rig: { unweighed: true }, statements: both(2, 6) });
  report.check(untested.some(({ of, missing }) => of.type === "limit" && of.field === "support" && missing.length > 0),
    "missing masses went unreported");
  report.done();
});

test("opposing pins produce findings while an unsupported interval follows gravity", () => {
  const report = inspect();
  const conflict = playSupport({
    times: [],
    statements: [
      ...both(2, 6),
      meetAt("opposite", during(2, 6), TRIAL_WORLD, pair("leftSole")),
    ],
  });
  report.check(isMissed(conflict, "opposite") || isMissed(conflict, pin("left", 2, 6).id),
    "a foot stands at two different places and nothing tells it");
  for (const stopped of [false, true]) {
    const leaves = stopped ? 3.25 : 3;
    const mid = (leaves + 3.75) / 2;
    const read = report.play({
      times: [leaves, mid, 3.75], rig: { top: 0, lower: 1 },
      statements: [
        ...both(2, leaves), ...both(3.75, 6),
        ...(stopped ? [legKeys(posture(mid, 0, 0, 0, true))] : []),
      ],
    });
    const expected = gravity * (3.75 - leaves) * (3.75 - leaves) / 8;
    const a = read.at(leaves)("pelvis").at.position.y;
    const b = read.at(3.75, "left")("pelvis").at.position.y;
    report.at(read.at(mid)("pelvis").at.position.y - (a + b) / 2, expected, "free interval " + leaves);
    report.check(!planted(read, "left", mid) && !planted(read, "right", mid), "unexpected bearing");
  }
  report.done();
});

test.each(["feet", "pivot", "open"] as const)(
  "a held entry is restored after a change of posture with %s supports",
  (kind) => {
    const report = inspect();
    const seated = xyz(0, 0.625, -0.375);
    const home = xyz(0, 1, 0);
    for (const snapshot of [false, true]) {
      const target = goalOnPlace("return", when(5), pair(), snapshot ? origin : home);
      assert.equal(target.aim.type, "frame");
      const read = report.play({
        times: [3, 4, 5],
        statements: [
          ...both(2, 6),
          // A horizontal thigh of 0.375 m places the pelvis exactly this far
          // back. The upright shank plus the ankle height is 0.625 m.
          legKeys(posture(2), posture(3, 90, 90), posture(4, 90, 90), posture(5), posture(6)),
          goalOnPlace("lower", when(3), pair(), seated),
          ...(kind === "feet" ? [] : [
            meetAt("pivot", during(3, 4), offsetFrom(TRIAL_WORLD, xyz(0, 0.5, -0.375)), pair("seat"), {
              hold: { turnX: { type: "open" } },
            }),
          ]),
          {
            ...target, approach: { from: when(4) },
            aim: {
              ...target.aim,
              ...(snapshot ? { in: { type: "held", at: when(2), frame: pair() } as const } : {}),
              ...(kind === "open" ? { hold: { ...target.aim.hold, y: { type: "open" as const } } } : {}),
            },
          },
        ],
      });
      const label = snapshot ? "snapshot" : "world";
      const start = read.at(2)("pelvis").at.position;
      report.point(start, home, label + " entry", 0.001);
      for (const side of ["left", "right"] as const) {
        const up = read.at(5, side);
        const low = read.at(3, side);
        const mark = label + " " + side;
        report.point(up("pelvis").at.position, start, mark + " return", 0.001);
        // Without a seat the soles alone bear, and they end 0.125 m behind the ankles. The balance is
        // stronger than the wish for the pelvis, so the wish is missed and told.
        if (kind === "feet") {
          const mass = centre(low).z;
          report.check(mass >= -0.125 - allowed, mark + " mass behind the soles at " + mass);
          report.check(isMissed(read, "lower"), mark + " missed place is not told");
        } else report.point(low("pelvis").at.position, seated, mark + " lowered", 0.001);
        for (const foot of sides) {
          const fixed = xyz(lateral(foot), 0, 0);
          report.point(up(foot + "Sole").at.position, fixed, mark + " " + foot + " standing", 0.001);
          report.point(low(foot + "Sole").at.position, fixed, mark + " " + foot + " bent", 0.001);
        }
      }
    }
    report.done();
  },
);

/** A requested inclination puts no restriction on the translation of the root. */
function pitchAt(time: number, angle: number): IAutoMovieStagingStatement {
  const open = { type: "open" } as const;
  return {
    type: "goal", id: "pitch" + time, when: { type: "moment", at: when(time) },
    aim: {
      type: "frame", in: TRIAL_WORLD, frame: pair(),
      hold: { x: open, y: open, z: open, turnX: { type: "held", value: angle } },
    },
  };
}

test.each(["entered", "free"] as const)(
  "a squat without a stated root height carries the full mass over the soles with %s ankles",
  (ankles) => {
    const keys = [posture(2, 0, 0, 0, true), posture(3, 95, 105), posture(4, 0, 0, 0, true)];
    const read = playSupport({
      times: [3, 4],
      statements: [
        ...both(2, 6), pitchAt(2, 0), pitchAt(3, 12), pitchAt(4, 0),
        legKeys(...keys.map((key) => ankles === "entered" ? key
          : { ...key, values: key.values.filter(({ of }) => !of.endsWith("Foot")) })),
      ],
    });
    const report = inspect();
    const h = 1e-5;
    for (const second of [2.5, 3, 3.5, 4]) {
      const sample = read.at(second);
      for (const side of sides) report.level(sample, side, xyz(lateral(side), 0, 0), "at " + second);
      if (second !== 3 && second !== 4) continue;
      const mass = centre(sample);
      const speed = (centre(read.at(second + h)).z - centre(read.at(second - h)).z) / (2 * h);
      const capture = mass.z + speed * Math.sqrt(mass.y / gravity);
      report.check(capture >= -0.125 - 1e-4 && capture <= 0.2 + 1e-4, "capture " + capture + " at " + second);
      if (second === 3) {
        const height = sample("pelvis").at.position.y;
        report.check(height < 0.8, "height " + height + " with capture " + capture);
      }
    }
    // Hips of 95, knees of 105 and a pitch of 12 degrees turn a foot by 22 over an ankle at 0, and the sole stays flat.
    if (ankles === "entered") report.check(isMissed(read, "angles"), "an untold miss of the ankles");
    report.done(read);
  },
);

test("the free hip between two jumps keeps the soles on their bearing patches", () => {
  const turns = [
    posture(3, 0, 90, 90, true), posture(3.25), posture(3.75),
    posture(4, 0, 90, 90, true), posture(4.25), posture(4.75), posture(5, 0, 90, 90, true),
  ];
  const read = playSupport({
    observeJoints: true,
    times: [3, 3.25, 3.75, 4, 4.25, 4.75], end: 5,
    rig: { top: 0, lower: 1, bounds: true },
    statements: [
      ...both(2, 3.25), ...both(3.75, 4.25), ...both(4.75, 5),
      legKeys(...turns.map((key) => ({ ...key, values: key.values.filter(({ of }) => !of.endsWith("Thigh")) }))),
    ],
  });
  const report = inspect();
  report.check(!read.checked.violations.some(({ of }) => of.type === "limit" && of.field === "range"),
    "a joint leaves its range during the free hip jumps");
  for (const start of [3.25, 4.25]) {
    const apex = start + 0.25;
    const arrival = start + 0.5;
    report.at(read.at(apex)("pelvis").at.position.y - 1, gravity / 32, "height " + apex);
    report.at(read.at(apex)("pelvis").velocity.linear.y, 0, "speed " + apex);
    report.at(read.at(arrival, "left")("pelvis").velocity.linear.y, -gravity / 4, "landing " + arrival);
    for (const side of sides) {
      report.check(!planted(read, side, start) && !planted(read, side, arrival, true) && planted(read, side, arrival),
        "flight " + side + " " + start);
      report.point(read.at(arrival, "left")(side + "Sole").velocity.linear,
        incoming(read, side, arrival), "incoming " + side + " " + arrival, 1e-6);
    }
  }
  const first = speeds(read.motion, 3.25, 3.75);
  const between = speeds(read.motion, 3.75, 4.25);
  const second = speeds(read.motion, 4.25, 4.75);
  const whole = speeds(read.motion, 3.25, 4.75);
  const base = read.at(3.75);
  for (const side of sides) {
    for (const name of [side + "Foot", side + "Toes"]) {
      report.check(first(name) >= gravity / 4 && second(name) >= gravity / 4, name + " in flight");
      report.at(whole(name), Math.max(first(name), between(name), second(name)), name + " union", 0);
    }
    report.check(!isContactMissed(read, side), side + " slips or lifts under a contact");
    const landed = read.at(4.75, "right");
    for (const time of [4.8, 4.875, 4.95, 5]) {
      const sample = read.at(time, "left");
      report.check(planted(read, side, time, true), side + " final hold " + time);
      for (const name of ["Heel", "Sole", "Toe"])
        report.point(sample(side + name).at.position, landed(side + name).at.position,
          side + name + " final hold " + time, allowed);
    }
    for (const time of [3.9, 4, 4.1, 4.25]) {
      const sample = read.at(time, "left");
      report.check(planted(read, side, time, true), side + " at " + time);
      for (const name of ["Heel", "Sole", "Toe"]) {
        const actual = sample(side + name).at.position;
        const expected = base(side + name).at.position;
        const detail = vclose(actual, expected, allowed) ? "" : landingTrace(read, side, time);
        report.point(actual, expected, side + name + " " + time + " " + detail, allowed);
      }
    }
  }
  report.done(read);
});

test.each([4.6, 5, 5.4])("a heel that returns at %d preserves a stated return to standing at five seconds", (lands) => {
  const back = goalOnPlace("return", when(5), pair(), origin);
  assert.equal(back.aim.type, "frame");
  const read = playSupport({
    times: [3, 4, 5, lands],
    statements: [
      ...sides.flatMap((side) => [
        { ...pin(side, 2, 6, xyz(lateral(side), 0, 0.125), "Ball"), hold: { turnX: { type: "open" as const } } },
        pin(side, 2, 3, xyz(lateral(side), 0, -0.125), "Heel"),
        pin(side, lands, 6, xyz(lateral(side), 0, -0.125), "Heel"),
      ]),
      goalOnPlace("dip", when(4), pair(), xyz(0, 0.875, 0)),
      {
        ...back, approach: { from: when(4) },
        aim: { ...back.aim, in: { type: "held", at: when(2), frame: pair() } },
      },
    ],
  });
  const report = inspect();
  const home = read.at(2)("pelvis").at.position;
  report.check(!isMissed(read, "return"), "a rolling heel preserves the stated return");
  for (const side of ["left", "right"] as const) {
    const up = read.at(5, side)("pelvis").at.position;
    report.at(up.y, home.y, side + " height at five", 0.04);
    report.point(up, home, side + " return", 0.001);
    for (const foot of sides)
      report.point(read.at(lands, side)(foot + "Heel").at.position, xyz(lateral(foot), 0, -0.125), side + foot, 0.001);
  }
  report.done(read);
});

test.each(["mass", "distance", "incompatible"] as const)(
  "the public report records the unsatisfied support requirement for %s",
  (problem) => {
    const conflict: IAutoMovieStagingStatement = problem === "mass"
      ? {
          type: "condition", id: "load", required: true, when: during(2, 6),
          that: { type: "within", measure: { type: "support", bodies: ["pair"] }, within: { least: 0 } },
        }
      : problem === "distance" ? pin("left", 3.75, 6, xyz(0, 0, 10))
        : meetAt("opposite", during(2, 6), TRIAL_WORLD, pair("leftSole"));
    const distance = problem === "distance";
    const requested = [
      pin("left", 2, distance ? 3 : 6), pin("right", 2, 6), conflict,
    ];
    const read = playSupport({
      times: [3, 3.75], rig: { unweighed: problem === "mass" }, statements: requested,
    });
    const output = read.report();
    const names = requested.map(({ id }) => id);
    const rows = output.statements.filter(({ statement }) => names.includes(statement.path.at(-1)!));
    const misses = rows.flatMap(({ statement, answers }) => answers.flatMap(({ outcome }) =>
      outcome.type === "met" ? [] : [{ id: statement.path.at(-1), kind: outcome.type }]));
    const evidence = JSON.stringify({
      problem, misses, held: read.held.length, violations: read.checked.violations.length,
      untested: read.checked.untested.length, findings: read.findings.map(({ kind }) => kind),
    });
    assert.equal(rows.length, 3, evidence);
    assert.ok(rows.every(({ unread }) => unread.length === 0), evidence);
    if (problem === "mass") assert.ok(misses.some(({ id }) => id === "load"), evidence);
    else assert.ok(misses.some(({ id }) => id === conflict.id || id === requested[0]!.id), evidence);
    assert.ok(read.checked.untested.length > 0 || read.checked.violations.length > 0 || read.held.length > 0, evidence);
  },
);
