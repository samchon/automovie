import { nrows } from "@automovie/config";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement as Movement } from "../../services/AutoMovieKinematicsMassMovement";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { refuseStaged } from "../test/refuseStaged";

test.each([[0.3, 0.3], [1, 0.3], [1, -0.05]])("a mass wanted at %s s %s m ahead presses inside its soles, and goes on where they bring it too late", (second, ahead): void => {
  const [height, tolerance]: readonly [number, number] = [0.9, 1e-3];
  const sole = (relation: number, middle: number): Movement.IContact => ({
    moves: null,
    at: {
      relation, normal: { x: 0, y: 1, z: 0 }, friction: 1, most: null, share: null, force: null, habit: null, pull: null,
      corners: [-0.1, 0.1].flatMap((z) => [-0.05, 0.05].map((x) => ({ x, y: 0, z: middle + z }))),
    },
  });
  const cuts: readonly number[] = [0, second + 0.1, 2];
  const { value } = Movement.move({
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
  const lead: number = (ahead > 0 ? 0.1 : 0.6) * (Math.cosh(second * Math.sqrt(9.81 / height)) - 1);
  assert.ok(way * there <= lead + tolerance, `${there} m for ${lead}`);
  if (lead > Math.abs(ahead)) assert.ok(Math.abs(there - ahead) <= tolerance, `${there} m`);
  else
    for (const time of seconds)
    assert.ok(time < second || way * at(time) >= way * there - tolerance, `${at(time)} m at ${time} s after ${there}`);
});

test("a mass that sets off for its first step and gets lower presses inside its soles", (): void => {
  const [height, tolerance]: readonly [number, number] = [0.52, 1e-3];
  const sole = (relation: number, x: number, z: number): Movement.IContact => ({
    moves: null,
    at: {
      relation, normal: { x: 0, y: 1, z: 0 }, friction: 1, most: null, share: null, force: null, habit: null, pull: null,
      corners: [-0.06, 0.06].flatMap((ahead) => [-0.03, 0.03].map((aside) => ({ x: x + aside, y: 0, z: z + ahead }))),
    },
  });
  const [left, right, landed] = [sole(0, 0.1, 0), sole(1, -0.1, 0), sole(2, -0.1, 0.32)];
  const plan: readonly (readonly [end: number, ...contacts: Movement.IContact[]])[] = [[0.35, left, right], [0.74, left], [1.045, left, landed], [1.5, landed]];
  const { value } = Movement.move({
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
    const own = plan.find(([end]) => second <= end)!.slice(1).flatMap((one) => (one as Movement.IContact).at.corners);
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

test("an untargeted release integrates only the departing trajectory", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  const start: Movement.IState = { centre: up, velocity: zero };
  const support: Movement.IPhase = {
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
    const release: Movement.IPhase = {
      ...support, phase: 2, interval: { start: 1, end: 2 }, contacts: [],
      pushes: [{ statement: 1, impulse: { x: 2, y: 8, z: 0 }, at: up }],
      applied: [{ statement: 2, force, moment: null }],
    };
    const phases: readonly Movement.IPhase[] = [
      support,
      { ...support, phase: 1, interval: { start: 1, end: 1 } },
      release,
      { ...support, phase: 3, interval: { start: 2, end: 2 } },
    ];
    for (const end of [null, { centre: { x: 0, y: 3, z: 0 }, velocity: zero }]) {
      reads = 0;
      const answer = Movement.move({
        groups: [{ phases, start, end, bodies: Int32Array.of(7), wishes: [] }],
        gravity: { x: 0, y: -8, z: 0 }, tolerance: 1e-6, holds: [],
      });
      assert.deepEqual(refuseStaged(answer).map(({ kind, segments }) => [kind, segments]), [
        ["range", ["phases", 1]], ["range", ["phases", 3]],
      ]);
      const { masses } = answer.value.groups[0]!;
      assert.deepEqual(masses.map(({ phase, load }) => [phase, load === null]), [[0, false], [2, true]]);
      const { centre } = masses[1]!;
      if (end) {
        assert.ok(nrows([evaluateStagedCurve(centre, 2)], [[0, 3, 0]], 1e-6));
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
  assert.ok(counts[0]! <= 2 * limit && counts[1]! <= 4 * limit, String(counts));
});
