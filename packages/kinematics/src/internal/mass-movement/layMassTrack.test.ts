import { nrows } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { refuseStaged } from "../test/refuseStaged";
import type { IMassCourse } from "./IMassCourse";
import { layMassTrack } from "./layMassTrack";
import { prepareLevelFrame } from "./prepareLevelFrame";

test("a distant free body cannot erase a force knot from an independent group", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const interval = { start: 0, end: 1 };
  const force: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 0.2, 1), coefficients: new Float64Array(24),
  };
  force.coefficients[12] = 1;
  const group = (x: number, body: number): AutoMovieKinematicsMassMovement.IGroup => ({
    bodies: Int32Array.of(body), start: { centre: { ...zero, x }, velocity: zero }, end: null, wishes: [],
    phases: [{ phase: 0, interval, mass: 1, contacts: [], inner: null,
      applied: body ? [] : [{ statement: 0, force, moment: null }] }],
  });
  const local = group(0, 0);
  const remote = group(1048576, 1);
  const read = (groups: AutoMovieKinematicsMassMovement.IGroup[]) => AutoMovieKinematicsMassMovement.move({
    groups, holds: [], gravity: { ...zero, y: -9.81 }, tolerance: 0.001,
  }).value.groups[groups.indexOf(local)]!.masses[0]!.centre;
  const alone = read([local]);
  assert.ok(alone.times.includes(0.2));
  for (const groups of [[local, remote], [remote, local]]) assert.deepEqual(read(groups), alone);
});

test.each([[0.3, 0.3], [1, 0.3], [1, -0.05]])("a mass wanted at %s s %s m ahead presses inside its soles, and goes on where they bring it too late", (second, ahead): void => {
  const [height, tolerance]: readonly [number, number] = [0.9, 1e-3];
  const sole = (relation: number, middle: number): AutoMovieKinematicsMassMovement.IContact => ({
    moves: null,
    at: {
      relation, normal: { x: 0, y: 1, z: 0 }, friction: 1, most: null, share: null, force: null, habit: null, pull: null,
      corners: [-0.1, 0.1].flatMap((z) => [-0.05, 0.05].map((x) => ({ x, y: 0, z: middle + z }))),
    },
  });
  const cuts: readonly number[] = [0, second + 0.1, 2];
  const { value } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance, holds: [],
    groups: [{
      bodies: Int32Array.of(0), end: null, start: { centre: { x: 0, y: height, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      phases: cuts.slice(1).map((end, phase) => ({
        phase, interval: { start: cuts[phase]!, end }, mass: 60, applied: [], inner: null, contacts: [sole(0, 0), sole(1, 0.5)],
      })),
      wishes: [{ second, statement: 0, rank: 1000, weight: 1, along: [{ direction: { x: 0, y: 0, z: 1 }, place: ahead }] }],
    }],
  });
  const { masses } = value.groups[0]!;
  const at = (time: number): number => evaluateStagedCurve(masses.find(({ interval }) => time <= interval.end)!.centre, time)[2]!;
  const seconds: readonly number[] = Array.from({ length: 161 }, (_, index) => index / 80);
  for (const time of seconds) {
    const { load, centre } = masses.find(({ interval }) => time <= interval.end)!;
    const [place, force]: readonly (readonly number[])[] = [centre, load!.force].map((curve) => evaluateStagedCurve(curve, time));
    const press: number = place![2]! - (place![1]! * force![2]!) / force![1]!;
    assert.ok(press > -0.1 - 2 * tolerance && press < 0.6 + 2 * tolerance, `the load at ${time} s: ${press}`);
  }
  const [there, way]: readonly [number, number] = [at(second), Math.sign(ahead)];
  // From rest the load can stand at most at the far edge behind the mass, which tips it by its pendulum.
  const factor: number = second * Math.sqrt(9.81 / height);
  const coshFactor: number = 0.5 * (AutoMovieGeometryMath.exp(factor) + AutoMovieGeometryMath.exp(-factor));
  const lead: number = (ahead > 0 ? 0.1 : 0.6) * (coshFactor - 1);
  assert.ok(way * there <= lead + tolerance, `${there} m for ${lead}`);
  if (lead > Math.abs(ahead)) assert.ok(Math.abs(there - ahead) <= tolerance, `${there} m`);
  else
    for (const time of seconds)
    assert.ok(time < second || way * at(time) >= way * there - tolerance, `${at(time)} m at ${time} s after ${there}`);
});

test("a mass that sets off for its first step and gets lower presses inside its soles", (): void => {
  const [height, tolerance]: readonly [number, number] = [0.52, 1e-3];
  const sole = (relation: number, x: number, z: number): AutoMovieKinematicsMassMovement.IContact => ({
    moves: null,
    at: {
      relation, normal: { x: 0, y: 1, z: 0 }, friction: 1, most: null, share: null, force: null, habit: null, pull: null,
      corners: [-0.06, 0.06].flatMap((ahead) => [-0.03, 0.03].map((aside) => ({ x: x + aside, y: 0, z: z + ahead }))),
    },
  });
  const [left, right, landed] = [sole(0, 0.1, 0), sole(1, -0.1, 0), sole(2, -0.1, 0.32)];
  const plan: readonly (readonly [end: number, ...contacts: AutoMovieKinematicsMassMovement.IContact[]])[] = [[0.35, left, right], [0.74, left], [1.045, left, landed], [1.5, landed]];
  const { value } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance, holds: [],
    groups: [{
      bodies: Int32Array.of(0), end: null, start: { centre: { x: 0, y: height, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      phases: plan.map(([end, ...contacts], phase) => ({
        phase, interval: { start: plan[phase - 1]?.[0] ?? 0, end }, mass: 20, applied: [], inner: null, contacts,
      })),
      wishes: [{ second: 1.045, statement: 0, rank: 1000, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: 0.499 }, { direction: { x: 0, y: 0, z: 1 }, place: 0.16 }] }],
    }],
  });
  const { masses } = value.groups[0]!;
  const beyond: readonly (readonly [second: number, x: number, z: number])[] = Array.from({ length: 149 }, (_, index) => (index + 0.5) / 100).flatMap((second) => {
    const { load, centre } = masses.find(({ interval }) => second <= interval.end)!;
    const [place, force]: readonly (readonly number[])[] = [centre, load!.force].map((curve) => evaluateStagedCurve(curve, second));
    const [x, z] = [0, 2].map((axis) => place![axis]! - (place![1]! * force![axis]!) / force![1]!);
    const own = plan.find(([end]) => second <= end)!.slice(1).flatMap((one) => (one as AutoMovieKinematicsMassMovement.IContact).at.corners);
    // Seen from above, soles one behind the other span no more than the box around them. Between them it is wider than what bears.
    const isInside: boolean = (["x", "z"] as const).every((axis) => {
      const places: readonly number[] = own.map((corner) => corner[axis]);
      const at: number = axis === "x" ? x! : z!;
      return at >= Math.min(...places) - 2 * tolerance && at <= Math.max(...places) + 2 * tolerance;
    });
    return isInside ? [] : [[second, x!, z!] as const];
  });
  assert.deepEqual(beyond, []);
});

/** One sole from 0.125 m behind the origin to 0.2 m ahead of it. */
const SOLE: AutoMovieKinematicsMassMovement.IContact = {
  moves: null,
  at: {
    relation: 0, normal: { x: 0, y: 1, z: 0 }, friction: 1, most: null, share: null, force: null, habit: null, pull: null,
    corners: [-0.125, 0.2].flatMap((z) => [-0.05, 0.05].map((x) => ({ x, y: 0, z }))),
  },
};

/** A mass of 60 kg that moves in the plane ahead: its height, its place ahead and the place ahead at which its load presses, if anything bears it. */
function lead(
  [height, ahead]: readonly [height: number, ahead: number],
  [up, on]: readonly [up: number, on: number],
  phases: readonly Pick<AutoMovieKinematicsMassMovement.IPhase, "interval" | "contacts" | "reaches">[],
  wish: readonly [second: number, ahead: number] | null,
): (second: number) => readonly [height: number, ahead: number, press: number | null] {
  const { value } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance: 1e-3, holds: [],
    groups: [{
      bodies: Int32Array.of(0), end: null, start: { centre: { x: 0, y: height, z: ahead }, velocity: { x: 0, y: up, z: on } },
      phases: phases.map((one, phase) => ({ phase, mass: 60, applied: [], inner: null, ...one })),
      wishes: wish ? [{ second: wish[0], statement: 0, rank: 1000, weight: 1, along: [{ direction: { x: 0, y: 0, z: 1 }, place: wish[1] }] }] : [],
    }],
  });
  return (second) => {
    const { centre, load } = value.groups[0]!.masses.find(({ interval }) => second <= interval.end)!;
    const [, y, z] = evaluateStagedCurve(centre, second);
    const force = load && evaluateStagedCurve(load.force, second);
    return [y!, z!, force && Math.abs(force[1]!) > UNLOADED ? z! - (y! * force[2]!) / force[1]! : null];
  };
}

/** Newtons up to which a force on these masses is only the rounding of its own reading, and presses nowhere. */
const UNLOADED: number = 1e-9;

test.each([-1, 1])("a free final support can catch an incoming velocity of either sign %i", (sign) => {
  const height = 1;
  const rate = sign * 0.3;
  // A constant pressure at v / sqrt(g / h) can catch this movement.
  // Fixing the last pressure to zero forces a different initial velocity.
  const interval = { start: 0, end: 0.05 };
  const { masses } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance: 1e-4, holds: [],
    groups: [{
      bodies: Int32Array.of(0), end: null, wishes: [],
      start: { centre: { x: 0, y: height, z: 0 }, velocity: { x: 0, y: 0, z: rate } },
      phases: [{ phase: 0, interval, contacts: [SOLE], mass: 60, applied: [], inner: null }],
    }],
  }).value.groups[0]!;
  const { centre, load } = masses[0]!;
  const initial = evaluateStagedCurve(centre, 0, 1)[2]!;
  assert.ok(Math.abs(initial - rate) < 1e-4, `incoming speed ${initial}`);
  for (const second of [0, 0.025, 0.05]) {
    const [, y, z] = evaluateStagedCurve(centre, second);
    const force = evaluateStagedCurve(load!.force, second);
    const press = z! - y! * force[2]! / force[1]!;
    assert.ok(press >= -0.125 && press <= 0.2, `pressure at ${second} is ${press}`);
    if (second === interval.end) {
      const speed = evaluateStagedCurve(centre, second, 1)[2]!;
      assert.ok(Math.abs(z! + speed / Math.sqrt(9.81 / y!) - press) < 1e-4);
    }
  }
});

test("a mass that goes aside on its way is never higher than its legs reach", (): void => {
  const [span, hip]: readonly [number, number] = [0.875, 0.125];
  const at = lead([1, -0.25], [0, 0], [{
    interval: { start: 2, end: 6 }, contacts: [SOLE],
    reaches: [{ span, fixed: true, middle: { kind: "place", width: 3, times: Float64Array.of(2, 6), coefficients: Float64Array.of(0, 0, 0, 0, hip, 0, 0, 0, -0.25, 0, 0, 0) } }],
  }], null);
  for (let index: number = 0; index <= 80; ++index) {
    const [y, z] = at(2 + index / 20);
    const most: number = hip + Math.sqrt(span * span - (z + 0.25) * (z + 0.25));
    assert.ok(y <= most + 1e-3, `${y} m for ${most} at ${2 + index / 20} s`);
  }
});

test.each([0.32, 0.5])("a mass that walks with steps of %s m presses on its soles to within half of the tolerance", (stride): void => {
  const [height, tolerance, both, swing]: readonly number[] = [0.52, 1e-3, 0.3, 0.4];
  const sole = (relation: number, z: number): AutoMovieKinematicsMassMovement.IContact => ({
    moves: null,
    at: {
      relation, normal: { x: 0, y: 1, z: 0 }, friction: 1, most: null, share: null, force: null, habit: null, pull: null,
      corners: [-0.06, 0.06].flatMap((ahead) => [-0.03, 0.03].map((aside) => ({ x: (relation % 2 ? -0.1 : 0.1) + aside, y: 0, z: z + ahead }))),
    },
  });
  // Feet stand at the start side by side, then each step goes one stride beyond the other foot.
  const soles = [sole(0, 0), sole(1, 0), ...[1, 2, 3, 4].map((step) => sole(step + 1, step * stride!))];
  const plan = [1, 2, 3, 4].flatMap((step) => {
    const begun: number = (step - 1) * (both! + swing!);
    return [
      { end: begun + both!, contacts: [soles[step - 1]!, soles[step]!] },
      { end: begun + both! + swing!, contacts: [soles[step]!] },
    ];
  });
  plan.push({ end: plan[plan.length - 1]!.end + 1, contacts: [soles[4]!, soles[5]!] });
  const { value } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance: tolerance!, holds: [],
    groups: [{
      bodies: Int32Array.of(0), end: null, start: { centre: { x: 0, y: height!, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      phases: plan.map(({ end, contacts }, phase) => ({
        phase, interval: { start: plan[phase - 1]?.end ?? 0, end }, mass: 20, applied: [], inner: null, contacts,
      })),
      wishes: [1, 2, 3, 4].map((step) => ({
        second: step * (both! + swing!), statement: step, rank: 1000, weight: 1,
        along: [{ direction: { x: 0, y: 1, z: 0 }, place: 0.499 }, { direction: { x: 0, y: 0, z: 1 }, place: (step - 0.5) * stride! }],
      })),
    }],
  });
  const { masses } = value.groups[0]!;
  let [most, at]: [number, number] = [0, 0];
  for (const { centre, interval, load } of masses) {
    const own = plan.find(({ end }) => interval.end <= end + 1e-9)!.contacts.flatMap((one) => one.at.corners.map(({ z }) => z));
    for (let index: number = 0; index <= 200; ++index) {
      const second: number = interval.start + ((interval.end - interval.start) * (index + 0.5)) / 201;
      const [place, force] = [centre, load!.force].map((curve) => evaluateStagedCurve(curve, second));
      const press: number = place![2]! - (place![1]! * force![2]!) / force![1]!;
      const over: number = Math.max(press - Math.max(...own), Math.min(...own) - press);
      if (over > most) [most, at] = [over, second];
    }
  }
  assert.ok(most <= tolerance! / 2, `${most} m beside the soles at ${at} s`);
});

test("a mass that sinks in little time rests on its sole with a third of its weight all the way", (): void => {
  const [mass, way, stands]: readonly [number, number, number] = [60, 0.180997, 1.5];
  const { value } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance: 1e-3, holds: [],
    groups: [{
      bodies: Int32Array.of(0), end: null, start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      phases: [{ phase: 0, interval: { start: 0, end: stands }, mass, applied: [], inner: null, contacts: [SOLE] }],
      wishes: [{ second: 0.3, statement: 0, rank: 1000, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: 1 - way }] }],
    }],
  });
  const [{ centre, load }] = value.groups[0]!.masses as [(typeof value.groups)[number]["masses"][number]];
  for (const second of [0.3, stands])
    assert.ok(Math.abs(evaluateStagedCurve(centre, second)[1]! - 1 + way) < 1e-9);
  // One cubic would ask for 6 * 0.180997 / 0.09 = 12.07 m/s² at first and pull the mass down.
  for (let index: number = 0; index <= 150; ++index) {
    const second: number = (stands * index) / 150;
    const push: number = evaluateStagedCurve(load!.force, second)[1]!;
    assert.ok(push > (mass * 9.81) / 3 - 1e-6, `${push} N at ${second} s`);
  }
});

test.each([0.2, 1])("a mass that lands with little room under it is stopped where its legs fold, %s s before its contacts change", (until): void => {
  // Two bars of 0.3 m that fold to 0.205 m, and a fall from 0.52 m.
  const [folded, fallen, end]: readonly [number, number, number] = [0.205, 0.2, 2];
  const lands = 0.52 - (9.81 * fallen * fallen) / 2;
  const borne = (start: number, stop: number): Pick<AutoMovieKinematicsMassMovement.IPhase, "interval" | "contacts" | "reaches"> => ({
    interval: { start, end: stop }, contacts: [SOLE],
    reaches: [{ span: 0.6, folded, fixed: true, middle: { kind: "place", width: 3, times: Float64Array.of(start, stop), coefficients: new Float64Array(12) } }],
  });
  const at = lead([0.52, 0], [0, 0], [{ interval: { start: 0, end: fallen }, contacts: [] }, borne(fallen, fallen + until), borne(fallen + until, end)], null);
  const step: number = 1 / 256;
  for (let second: number = fallen + 2 * step; second < end - step; second += step) {
    const [before, here, after] = [second - step, second, second + step].map((time) => at(time)[0]);
    assert.ok(here! >= folded - 1e-3, `${here} m at ${second} s`);
    assert.ok(here! <= lands + 1e-3, `${here} m at ${second} s`);
    const rise: number = (before! - 2 * here! + after!) / (step * step);
    // The sole catches it with no more than nine weights within 0.19 s, and bears a third of the weight from then on.
    assert.ok(rise < 8 * 9.81, `${rise} m/s2 at ${second} s`);
    if (second > fallen + 0.19) assert.ok(rise >= (-2 / 3) * 9.81 - 0.05, `${rise} m/s2 at ${second} s`);
  }
});

test.each([
  // It comes down again after 0.3 s, 0.06 m on, and its speed takes it no farther than its sole.
  ["lands beside its way", [1, -0.05], [9.81 * 0.15, 0.2], 0.3, 0.0375],
  // Its sole can give it no speed ahead from there, so what is wanted counts.
  ["begins behind its sole", [1, -0.375], [0, 0], 0, 0],
] as const)("a mass that %s comes to where it is wanted over its sole", (_, place, rate, landed, wanted): void => {
  const until: number = landed + 1;
  const at = lead(place, rate, [
    ...(landed ? [{ interval: { start: 0, end: landed }, contacts: [] }] : []),
    { interval: { start: landed, end: until + 1 }, contacts: [SOLE] },
  ], [until, wanted]);
  assert.ok(Math.abs(at(until)[1] - wanted) <= 1e-3, `${at(until)[1]} m for ${wanted}`);
  // One that lands over its sole keeps its load there on all of its way.
  if (landed)
    for (let index: number = 1; index < 100; ++index) {
      const press: number = at(landed + index / 50)[2]!;
      assert.ok(press > -0.127 && press < 0.202, `the load at ${landed + index / 50} s: ${press}`);
    }
});

test("a mass that is wanted where it lands and nowhere later comes back there once it stands", (): void => {
  const at = lead([1, -0.05], [9.81 * 0.15, 0.2], [
    { interval: { start: 0, end: 0.3 }, contacts: [] },
    { interval: { start: 0.3, end: 2.3 }, contacts: [SOLE] },
  ], [0.3, 0.0375]);
  assert.ok(Math.abs(at(2.3)[1] - 0.0375) <= 1e-3, `${at(2.3)[1]} m`);
  for (let index: number = 1; index < 100; ++index) {
    const press: number = at(0.3 + index / 50)[2]!;
    assert.ok(press > -0.127 && press < 0.202, `the load at ${0.3 + index / 50} s: ${press}`);
  }
});

test("a sole under a travelling mass releases and catches it without a sideways impulse", (): void => {
  const { value } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance: 1e-3, holds: [],
    groups: [{
      bodies: Int32Array.of(0), end: null,
      start: { centre: { x: 0, y: 0.52, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      phases: [0.65, 1.05, 1.55].map((end, phase) => ({
        phase, interval: { start: [0, 0.65, 1.05][phase]!, end }, mass: 60,
        applied: [], inner: null, contacts: phase === 1 ? [] : [SOLE],
      })),
      wishes: [{ second: 1.05, statement: 0, rank: 1000, weight: 1, along: [{ direction: { x: 0, y: 0, z: 1 }, place: 0.19 }] }],
    }],
  });
  const [push, flight, catchAt] = value.groups[0]!.masses;
  const edges = [push!, catchAt!].map(({ centre, load }, index) => {
    const second: number = index === 0 ? 0.65 : 1.05;
    const [, y, z] = evaluateStagedCurve(centre, second);
    const [, up, on] = evaluateStagedCurve(load!.force, second);
    const [, lift, ahead] = evaluateStagedCurve(centre, second, 2);
    const speed = evaluateStagedCurve(centre, second, 1);
    const free = evaluateStagedCurve(flight!.centre, second, 1);
    // The sole gives no reaction at all at either edge, so where it presses beside that is
    // the limit just before the release and just behind the landing, the ratio of the rates of the force.
    const [, more, aside] = evaluateStagedCurve(load!.force, second, 1);
    const rise = index === 0 ? -more! : more!;
    const bears = Math.abs(up!) <= UNLOADED && Math.abs(on!) <= UNLOADED && rise > 0 && Math.abs(aside!) <= rise;
    return { second, up: up!, on: on!, more: more!, aside: aside!, press: z! - (y! * aside!) / more!, bears,
      force: nrows([[up!, on!]], [[60 * (lift! + 9.81), 60 * ahead!]], 1e-8),
      continuous: nrows([speed], [free], 1e-8) };
  });
  assert.ok(edges.every(({ press, bears, force, continuous }) =>
    force && continuous && bears && press > -0.127 && press < 0.202,
  ), JSON.stringify(edges));
});

test("a mass that is wanted near the edge of its sole after a flight lands where the sole catches it", (): void => {
  const at = lead([0.52, 0], [0, 0], [
    { interval: { start: 0, end: 0.65 }, contacts: [SOLE] },
    { interval: { start: 0.65, end: 1.05 }, contacts: [] },
    { interval: { start: 1.05, end: 1.55 }, contacts: [SOLE] },
  ], [1.05, 0.19]);
  assert.ok(at(1.05)[1] > 0.1, `${at(1.05)[1]} m`);
  for (let index: number = 1; index < 155; ++index) {
    const press: number | null = at(index / 100)[2];
    assert.ok(press === null || (press > -0.127 && press < 0.202), `the load at ${index / 100} s: ${press}`);
  }
});

test("two calculated seconds of one bend make no piece of their own, and what sets in there still does", (): void => {
  // The limbs of one side bend 0.4 ns before those of the other, and together they ask for 12 N m from then on.
  const [bend, gap, twist]: readonly [number, number, number] = [0.5, 4e-10, 12];
  const inner: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, bend, bend + gap, 1),
    coefficients: Float64Array.from({ length: 36 }, (_, index) => (index === 13 ? twist / 2 : index === 24 ? (twist / 2) * gap : index === 25 ? twist : 0)),
  };
  const { value } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, tolerance: 1e-3, holds: [],
    groups: [{
      bodies: Int32Array.of(0), end: null, start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      phases: [{ phase: 0, mass: 60, applied: [], inner, interval: { start: 0, end: 1 }, contacts: [SOLE] }], wishes: [],
    }],
  });
  const { load } = value.groups[0]!.masses[0]!;
  const { times, coefficients } = load!.moment;
  assert.ok(times.every((time, index) => index === 0 || time - times[index - 1]! > 1e-7), times.join());
  const piece: number = times.findIndex((time) => Math.abs(time - bend) < 1e-6);
  assert.ok(piece > 0);
  // The whole moment stands from the begin of the piece behind the bend, and none of it before.
  assert.ok(Math.abs(coefficients[12 * piece]! - twist) < 1e-9, `${coefficients[12 * piece]} N m`);
  assert.ok(Math.abs(coefficients[12 * (piece - 1)]!) < 1e-9 && Math.abs(coefficients[12 * (piece - 1) + 1]!) < 1e-6);
});

test("an untargeted release integrates only the departing trajectory", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  const start: AutoMovieKinematicsMassMovement.IState = { centre: up, velocity: zero };
  const support: AutoMovieKinematicsMassMovement.IPhase = {
    phase: 0, interval: { start: 0, end: 1 }, mass: 2, applied: [], inner: null,
    contacts: [{
      moves: null,
      at: {
        relation: 0, normal: up, corners: [zero], friction: 1,
        most: null, share: null, force: null, habit: null, pull: null,
      },
    }],
  };
  const counts: number[] = [];
  const aimed: number[] = [];
  for (const count of [2, 4]) {
    const coefficients: Float64Array = new Float64Array(12 * count);
    for (let i: number = 0; i < count; ++i) {
      coefficients[i * 12] = 4;
      coefficients[i * 12 + 8] = -8;
    }
    let reads: number = 0;
    const force: IAutoMovieStagedCurve = {
      kind: "place", width: 3,
      times: Float64Array.from({ length: count + 1 }, (_, i) => 1 + i / count),
      get coefficients(): Float64Array {
        ++reads;
        return coefficients;
      },
    };
    const release: AutoMovieKinematicsMassMovement.IPhase = {
      ...support, phase: 2, interval: { start: 1, end: 2 }, contacts: [],
      pushes: [{ statement: 1, impulse: { x: 2, y: 8, z: 0 }, at: up }],
      applied: [{ statement: 2, force, moment: null }],
    };
    const phases: readonly AutoMovieKinematicsMassMovement.IPhase[] = [
      support,
      { ...support, phase: 1, interval: { start: 1, end: 1 } },
      release,
      { ...support, phase: 3, interval: { start: 2, end: 2 } },
    ];
    for (const height of [null, 1, 2]) {
      const end = height === null ? null : { centre: { x: 0, y: 3, z: 0 }, velocity: zero };
      reads = 0;
      const answer = AutoMovieKinematicsMassMovement.move({
        groups: [{
          phases, start, end, bodies: Int32Array.of(7),
          wishes: height === 1 ? [{ second: 1, statement: 3, rank: 0, weight: 1, along: [{ direction: up, place: 1 }] }] : [],
        }],
        gravity: { x: 0, y: -8, z: 0 }, tolerance: 1e-6, holds: [],
      });
      assert.deepEqual(refuseStaged(answer).map(({ kind, segments }) => [kind, segments]), [
        ["range", ["phases", 1]], ["range", ["phases", 3]],
      ]);
      const { masses } = answer.value.groups[0]!;
      assert.deepEqual(masses.map(({ phase, load }) => [phase, load === null]), [[0, false], [2, true]]);
      const { centre } = masses[1]!;
      if (end) {
        assert.ok(nrows([evaluateStagedCurve(centre, 1)], [[0, height!, 0]], 1e-6));
        if (height === 2) {
          // Without a departure key the approach has already climbed half of the rise.
          assert.ok(nrows([evaluateStagedCurve(centre, 1.5)], [[-0.25, 3.5, 0.5]], 1e-6));
          assert.ok(reads <= count * 12);
          continue;
        }
        aimed.push(reads);
        assert.ok(nrows([evaluateStagedCurve(centre, 2)], [[0, 3, 0]], 1e-6));
        // A constant acceleration over a second places the midpoint
        // one eighth of the acceleration below the chord.
        assert.ok(nrows([evaluateStagedCurve(centre, 1.5)], [[-0.25, 3, 0.5]], 1e-6));
        continue;
      }
      for (const t of [1, 0, 0.25, 0.75, 0.5]) {
        assert.ok(nrows([
          evaluateStagedCurve(centre, 1 + t),
          evaluateStagedCurve(centre, 1 + t, 1),
        ], [
          [t + t * t, 1 + 4 * t * (1 - t), -2 * t * t],
          [1 + 2 * t, 4 - 8 * t, -4 * t],
        ], 1e-6));
      }
      counts.push(reads);
    }
  }
  // Three force samples per piece for each of two tracks, once to lay and once to write.
  const limit: number = 3 * 2 * 2;
  assert.ok(aimed[0]! <= 2 * limit && aimed[1]! <= 4 * limit, String(aimed));
  assert.ok(counts[0]! <= 2 * limit && counts[1]! <= 4 * limit, String(counts));
});

for (const count of [16, 32]) {
  test(`a mass that rises from a resolved low point keeps a compressive load through ${count} releases`, () => {
    const zero = { x: 0, y: 0, z: 0 };
    const up = { ...zero, y: 1 };
    const still = { place: zero, rate: zero };
    const world = {
      frame: prepareLevelFrame(up), gravity: { ...zero, y: -9.81 },
      fall: 9.81, tolerance: 1e-5, near: 1e-12, fine: 1e-12, close: 1e-6,
    };
    const feet = [1, -1].flatMap((x) => [1, -1].map((z) => ({
      ...SOLE, at: { ...SOLE.at, relation: 2 * x + z + 3, corners: [{ x: x / 8, y: 0, z: z / 4 }] },
    })));
    const mass = 400;
    const request = (second: number, place: number) =>
      ({ second, rank: 0, weight: 1, along: [{ direction: up, place }] });
    const visits = Array.from({ length: count }, (_, i) => i);
    const height = 0.8;
    const run = (rise: number) => {
      const stretches = visits.flatMap((i) => [0, 1].map((side) => {
        const begin = i + side / 2;
        const end = begin + 0.5;
        return {
          begin, end, holders: [], law: "borne" as const, pushes: [], joins: [],
          source: {
            phase: i * 2 + side, interval: { start: begin, end }, mass,
            contacts: side ? feet.slice(0, 3) : feet, applied: [], inner: null,
          },
        };
      }));
      const course: IMassCourse = {
        base: null, start: { place: { ...zero, y: height + rise }, rate: zero }, end: null,
        wants: visits.flatMap((i) => [
          request(i + 0.49893674073275546, height),
          request(i + 0.5, height + rise),
        ]),
        stretches,
      };
      let carries = 0;
      const track = layMassTrack(course, world, () => {
        ++carries;
        return still;
      }, { seconds: [], read: () => still }, stretches.map(() => null), () => [], stretches.map(() => []));
      assert.ok(carries <= 64 * count, `${carries} carrier reads for ${count} releases`);
      return track;
    };
    // The middle rise exceeds what one cubic can brake, but two can.
    // It must still reach the requested height exactly.
    const divided = run(0.0000015);
    assert.ok(divided.seconds.length > 3 * count + 1);
    for (const i of visits)
      assert.ok(Math.abs(divided.read(i + 0.5, "left").place.y - height - 0.0000015) < 1e-12);
    for (const rise of [0.0000005, 0.00002]) {
      const track = run(rise);
      for (const i of visits) {
        const at = i + 0.49893674073275546;
        const released = i + 0.5;
        const time = released - at;
        const first = track.read(at, "right");
        const last = track.read(released, "left");
        assert.ok(Math.abs(first.place.y - height) < 1e-12);
        assert.ok(Math.abs(first.rate.y) < 1e-10 && Math.abs(last.rate.y) < 1e-10);
        assert.ok(Math.abs(track.read(released, "right").place.y - last.place.y) < 1e-12);
        // A cubic between two stops has affine acceleration. Its least
        // normal load on the rise is therefore on the left of release.
        const distance = last.place.y - first.place.y;
        const least = mass * (world.fall - (6 * distance) / (time * time));
        assert.ok(least >= mass * world.fall / 3 - 1e-5, `${least} N before ${released}`);
        const feasible = Math.min(rise, world.fall * time * time / 9);
        assert.ok(Math.abs(distance - feasible) <= 1e-12);
      }
    }
  });
}

test.each([true, false])("a moving reach centre can lower a level track between its keys (fixed %s)", (fixed) => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { place: zero, rate: zero };
  const world = {
    frame: prepareLevelFrame({ ...zero, y: 1 }), gravity: { ...zero, y: -10 },
    fall: 10, tolerance: 1e-4, near: 1e-12, fine: 1e-12, close: 1e-6,
  };
  const track = (drop: number, count: number = 1, probes: number[] = []) => {
    const coefficients = new Float64Array(24);
    coefficients.set([0, 0, -12 * drop, 16 * drop], 4);
    coefficients.set([-drop, 0, 12 * drop, -16 * drop], 16);
    const middle: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1), coefficients,
      ...(count > 1 && { repeats: { count, rise: new Float64Array(3) } }),
    };
    return layMassTrack({
      base: null, start: { place: { ...zero, y: 1 }, rate: zero }, end: null, wants: [],
      stretches: [{
        begin: 0, end: count, holders: [], law: "borne", pushes: [], joins: [],
        source: {
          phase: 0, interval: { start: 0, end: count }, mass: 60, contacts: [SOLE], applied: [], inner: null,
          reaches: [{ span: 1, fixed, middle }, { span: 2, fixed, middle }],
        },
      }],
    }, world, () => still, {
      seconds: [0, count],
      read: (second) => {
        probes.push(second);
        return still;
      },
    }, [null], () => [], [[]]);
  };
  const lowered = track(0.02);
  assert.ok(Math.abs(lowered.read(0.5, "right").place.y - 0.98) < world.tolerance);
  assert.equal(lowered.read(1, "left").place.y, 1);
  const repeated = track(0.02, 2);
  assert.ok(Math.abs(repeated.read(1.5, "right").place.y - 0.98) < world.tolerance);
  const probes: number[] = [];
  track(-0.02, 2, probes);
  assert.deepEqual(probes.filter((time) => time % 1 === 0.5), [0.5, 1.5]);
  for (const drop of [-0.02, world.tolerance / 2])
    assert.deepEqual(track(drop).seconds, [0, 1], "a reachable knot adds no height key");
});

test.each(["down", "across", "diagonal"])("a moving reach can dip below the stance between equal ends and midpoint (%s)", (direction) => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { place: zero, rate: zero };
  const world = {
    frame: prepareLevelFrame({ ...zero, y: 1 }), gravity: { ...zero, y: -10 },
    fall: 10, tolerance: 1e-4, near: 1e-12, fine: 1e-12, close: 1e-6,
  };
  const coefficients = new Float64Array(12);
  const across = direction === "down" ? 0 : 0.4;
  const factor = direction === "across" ? 0 : 1;
  coefficients.set([across, 0.003, -0.009, 0.006].map((c) => across ? c : 0));
  coefficients.set([0, -0.0015, 0.0045, -0.003].map((c) => factor * c), 4);
  const span = Math.hypot(1, across);
  const middle: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients,
  };
  const height = layMassTrack({
    base: null, start: { place: { ...zero, y: 1 }, rate: zero }, end: null, wants: [],
    stretches: [{
      begin: 0, end: 1, holders: [], law: "borne", pushes: [], joins: [],
      source: {
        phase: 0, interval: { start: 0, end: 1 }, mass: 60, contacts: [SOLE], applied: [], inner: null,
        reaches: [{ span, fixed: true, middle }],
      },
    }],
  }, world, () => still, { seconds: [0, 1], read: () => still }, [null], () => [], [[]]);
  for (let i = 0; i <= 100; ++i) {
    const t = i / 100;
    const bend = t * (t - 0.5) * (t - 1);
    const offset = across ? across + 0.006 * bend : 0;
    const limit = Math.sqrt(span * span - offset * offset) - factor * 0.003 * bend;
    assert.ok(height.read(t, "right").place.y <= limit + world.tolerance, String(t));
  }
});

test("a stated rise before a short reach leaves room to descend under gravity", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { place: zero, rate: zero };
  const world = {
    frame: prepareLevelFrame({ ...zero, y: 1 }), gravity: { ...zero, y: -10 },
    fall: 10, tolerance: 1e-4, near: 1e-12, fine: 1e-12, close: 1e-6,
  };
  const course: IMassCourse = {
    base: null, start: { place: { ...zero, y: 0.8 }, rate: zero }, end: null,
    wants: [{ second: 0.5, rank: 0, weight: 1, along: [{ direction: { ...zero, y: 1 }, place: 0.95 }] }],
    stretches: [{
      begin: 0, end: 0.6, holders: [], law: "borne", pushes: [], joins: [],
      source: {
        phase: 0, interval: { start: 0, end: 0.6 }, mass: 60, contacts: [SOLE], applied: [], inner: null,
        reaches: [{ span: 1, fixed: true, middle: {
          kind: "place", width: 3, times: Float64Array.of(0, 0.6), coefficients: new Float64Array(12),
        } }],
      },
    }],
  };
  const track = layMassTrack(course, world, () => still, {
    seconds: [0, 0.5, 0.6],
    read: (t) => ({ place: { ...zero, z: Math.max(0, (t - 0.5) * 6) }, rate: zero }),
  }, [null], () => [], [[]]);
  const top = track.read(0.5, "right").place.y;
  const landed = track.read(0.6, "left").place.y;
  assert.ok(top > 0.8 && top - landed <= world.fall * (0.1 * 0.1) / 6, `drop from ${top} to ${landed}`);
  assert.ok(Math.abs(landed - 0.8) <= 1e-12);
});

test("the height track follows the horizontal lead only for a pinned chain", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { place: zero, rate: zero };
  const world = {
    frame: prepareLevelFrame({ ...zero, y: 1 }), gravity: { ...zero, y: -10 },
    fall: 10, tolerance: 1e-4, near: 1e-12, fine: 1e-12, close: 1e-6,
  };
  const span = 1.016;
  const middle = {
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  } as const;
  const height = 0.872;
  for (const fixed of [true, false])
    for (const back of [0, 0.08, 0.124, 0.228]) {
      const lead = 0.588 - back;
      const course: IMassCourse = {
        base: null, start: { place: { ...zero, y: height }, rate: zero }, end: null, wants: [],
        stretches: [{
          begin: 0, end: 1, holders: [], law: "borne", pushes: [], joins: [],
          source: {
            phase: 0, interval: { start: 0, end: 1 }, mass: 60, contacts: [SOLE], applied: [], inner: null,
            reaches: [{ span, fixed, middle }],
          },
        }],
      };
      const track = layMassTrack(course, world, () => still, {
        seconds: [0, 1],
        read: (second) => ({ place: { ...zero, z: lead * second }, rate: { ...zero, z: lead } }),
      }, [null], () => [], [[]]);
      const end = track.read(1, "left").place.y;
      const cap = Math.sqrt(span * span - lead * lead);
      assert.ok(Math.abs(end - (fixed ? Math.min(height, cap) : height)) <= 1e-12);
      if (fixed && back === 0) assert.ok(end < 0.829);
    }
});

test("a held mass aims across idle phases without revisiting every wish and join", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  const still = { place: zero, rate: zero };
  const world = {
    frame: prepareLevelFrame(up), gravity: { x: 0, y: -10, z: 0 },
    fall: 10, tolerance: 1e-4, near: 1e-12, fine: 1e-12, close: 1e-6,
  };
  for (const count of [32, 64]) {
    let wishes: number = 0;
    let joins: number = 0;
    const course: IMassCourse = {
      base: null,
      start: still,
      end: { place: { x: 1, y: 0, z: 0 }, rate: zero },
      stretches: Array.from({ length: count }, (_, phase) => ({
        begin: phase, end: phase + 1, holders: [1], law: "borne", pushes: [],
        get joins(): readonly [] {
          ++joins;
          return [];
        },
        source: {
          phase, interval: { start: phase, end: phase + 1 }, mass: 2,
          contacts: [], applied: [], inner: null,
        },
      })),
      wants: Array.from({ length: count }, (_, index) => ({
        get second(): number {
          ++wishes;
          return count - index;
        },
        rank: 1, weight: 1, along: [{ direction: up, place: 0 }],
      })),
    };
    const track = layMassTrack(course, world, () => still, null,
      course.stretches.map(() => null), () => [], course.stretches.map(() => []));
    assert.ok(wishes > 0 && wishes <= 2 * count, String(wishes));
    assert.ok(joins > 0 && joins <= 12 * count, String(joins));
    for (let i = 0; i <= count; ++i)
      assert.equal(track.read(i, "left").place.x, i / count);
  }
});

test("a zero-gravity mass returns to its stated height after lowering while positive gravity still brakes", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  const still = { place: zero, rate: zero };
  const level = { seconds: [], read: () => still };
  const run = (fall: number, duration: number) => {
    const world = {
      frame: prepareLevelFrame(up),
      gravity: { x: 0, y: -fall, z: 0 },
      fall,
      tolerance: 1e-4,
      near: 1e-12,
      fine: 1e-12,
      close: 1e-6,
    };
    const course: IMassCourse = {
      base: null,
      start: { place: { x: 0, y: 0.45, z: 0 }, rate: zero },
      end: null,
      wants: [
        { second: 0.6, rank: 0, weight: 1, along: [{ direction: up, place: 0.4275 }] },
        { second: 0.6 + duration, rank: 0, weight: 1, along: [{ direction: up, place: 0.45 }] },
      ],
      stretches: [{
        begin: 0, end: 2.6, holders: [], law: "borne", pushes: [], joins: [],
        source: {
          phase: 0, interval: { start: 0, end: 2.6 }, mass: 20, contacts: [SOLE], applied: [], inner: null,
        },
      }],
    };
    return layMassTrack(course, world, () => still, level, [null], () => [], [[]]);
  };
  // Without gravity there is no weight-braking cap, so the return meets 0.45 exactly
  // even at the same short 0.05 s duration where gravity brakes.
  const zeroG = run(0, 0.6);
  assert.ok(Math.abs(zeroG.read(0.6, "left").place.y - 0.4275) <= 1e-12);
  assert.ok(Math.abs(zeroG.read(1.2, "left").place.y - 0.45) <= 1e-12, String(zeroG.read(1.2, "left").place.y));
  const zeroGShort = run(0, 0.05);
  assert.ok(Math.abs(zeroGShort.read(0.65, "left").place.y - 0.45) <= 1e-12, String(zeroGShort.read(0.65, "left").place.y));
  // Positive control: under gravity over a short 0.05 s rise, braking still caps the rise.
  const braked = run(9.81, 0.05);
  assert.ok(braked.read(0.65, "left").place.y < 0.44, String(braked.read(0.65, "left").place.y));
});

test("defers unused carrier and level reads in listCaps when gravity is zero and no reach chains exist", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  const still = { place: zero, rate: zero };
  const runCounted = (fall: number, withReach: boolean) => {
    let levelReads = 0;
    let carrierReads = 0;
    const world = {
      frame: prepareLevelFrame(up),
      gravity: { x: 0, y: -fall, z: 0 },
      fall,
      tolerance: 1e-4,
      near: 1e-12,
      fine: 1e-12,
      close: 1e-6,
    };
    const wants = Array.from({ length: 8 }, (_, i) => ({
      second: (i + 1) * 0.2,
      rank: 0,
      weight: 1,
      along: [{ direction: up, place: 0.45 + (i % 2 === 0 ? -0.02 : 0) }],
    }));
    const reaches = withReach
      ? [{
          middle: {
            kind: "place" as const,
            width: 3 as const,
            times: Float64Array.of(0, 2),
            coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
          },
          span: 0.6,
          fixed: true,
        }]
      : undefined;
    const course: IMassCourse = {
      base: null,
      start: { place: { x: 0, y: 0.45, z: 0 }, rate: zero },
      end: null,
      wants,
      stretches: [{
        begin: 0, end: 2, holders: [], law: "borne", pushes: [], joins: [],
        source: {
          phase: 0, interval: { start: 0, end: 2 }, mass: 20, contacts: [SOLE], applied: [], inner: null,
          ...(reaches ? { reaches } : {}),
        },
      }],
    };
    const track = layMassTrack(
      course,
      world,
      () => {
        ++carrierReads;
        return still;
      },
      {
        seconds: [],
        read: () => {
          ++levelReads;
          return still;
        },
      },
      [null],
      () => [],
      [[]],
    );
    return { track, levelReads, carrierReads };
  };
  const zeroNoReach = runCounted(0, false);
  // Deferring listCaps/bound reach reads cuts levelReads from 34 down to the 8 want aims.
  assert.equal(zeroNoReach.levelReads, 8, `expected only 8 want level reads without reaches, got ${zeroNoReach.levelReads}`);
  assert.ok(Math.abs(zeroNoReach.track.read(0.4, "left").place.y - 0.45) <= 1e-12);

  // Positive control: with gravity and active reach, both level and carrier reads increase in listCaps
  // to enforce future reach caps (at least 2 carrier reads per interior key).
  const gravityWithReach = runCounted(9.81, true);
  assert.ok(gravityWithReach.levelReads > zeroNoReach.levelReads, "positive control: active reach must read level in listCaps/bound");
  assert.ok(
    gravityWithReach.carrierReads - zeroNoReach.carrierReads >= 14,
    `expected listCaps deferral to save >= 14 carrier reads, got ${zeroNoReach.carrierReads} vs ${gravityWithReach.carrierReads}`,
  );
});
