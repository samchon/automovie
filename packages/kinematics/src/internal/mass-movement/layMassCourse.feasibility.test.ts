import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { acceptStaged } from "../test/acceptStaged";
import type { IMassTrack } from "./IMassTrack";
import { checkMassReach } from "./checkMassReach";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { readVectorCurve } from "./readVectorCurve";
import { reachedHeights } from "./reachedHeights";
import { writeMassRecords } from "./writeMassRecords";

const zero = { x: 0, y: 0, z: 0 };
const up = { ...zero, y: 1 };
const world = {
  frame: prepareLevelFrame(up), gravity: { ...zero, y: -10 }, near: 1e-12, tolerance: 0.0001,
};
const sole = {
  relation: 0, normal: up, friction: 1, most: null, share: null, force: null, habit: null, pull: 0,
  corners: [-0.1, 0.1].flatMap((x) => [-0.1, 0.1].map((z) => ({ x, y: 0, z }))),
};

function support(centre: IAutoMovieVector3, acceleration: IAutoMovieVector3, contacts: readonly AutoMovieKinematicsMassSupport.IContact[] = [sole], mass = 60) {
  return acceptStaged(AutoMovieKinematicsMassSupport.measure({
    mass, gravity: world.gravity, centre, acceleration, contacts,
    turning: zero, force: zero, moment: zero, tolerance: 1e-6, loads: true,
  }));
}

/** Reconstruct the reaction on each side of a retained cut, including the actual height. */
function record(mass: number, track: IMassTrack) {
  const begin = track.seconds[0]!;
  const end = track.seconds.at(-1)!;
  const [written] = writeMassRecords(Int32Array.of(0), [{
    begin, end, law: "borne", joins: [], pushes: [], holders: [],
    source: {
      phase: 0, interval: { start: begin, end }, mass, contacts: [{ at: sole, moves: null }], applied: [], inner: null,
    },
  }], track, world, () => ({ force: zero, moment: zero }));
  return (second: number, side: "left" | "right") => {
    const centre = readVectorCurve(written!.centre, second, side);
    const force = readVectorCurve(written!.load!.force, second, side);
    const acceleration = { x: force.x / mass, y: force.y / mass - 10, z: force.z / mass };
    const pressure = centre.z - centre.y * force.z / force.y;
    const { reserve } = support(centre, acceleration, [sole], mass);
    assert.ok(Math.abs(reserve - (0.1 - Math.abs(pressure))) < 1e-6);
    return { centre, force, reserve, recorded: written!.centre };
  };
}

test("the same four corners in a run lose support on only one side of a lift change", () => {
  const cut = 0.3978831896085416;
  const read = record(60, {
    seconds: [cut - 0.05, cut, cut + 0.05],
    read: (second) => {
      const t = second - cut;
      const y = (t < 0 ? 820.145 : 410.422) / 60 - 10;
      const z = 228.04 / 60;
      return {
        place: { x: 0, y: 0.8 + y * t * t / 2, z: 0.22 + z * t * t / 2 },
        rate: { x: 0, y: y * t, z: z * t },
      };
    },
  });
  const left = read(cut, "left");
  const right = read(cut, "right");
  assert.ok(Math.abs(left.force.y - 820.145) < 1e-8);
  assert.ok(Math.abs(right.force.y - 410.422) < 1e-8);
  assert.ok(left.reserve > 0.09 && right.reserve < -0.12);
});

const radius = Math.hypot(1, 0.15);
const excess = ({ x, y, z }: IAutoMovieVector3) => Math.hypot(x, y, z + 0.15) - radius;

test.each([false, true])("a sliding reach allows sideways travel that a fixed chain cannot follow (fixed %s)", (fixed) => {
  const coefficients = new Float64Array(12);
  coefficients.set([0, 8, -8, 0]);
  const result = AutoMovieKinematicsMassMovement.move({
    gravity: world.gravity, tolerance: world.tolerance, holds: [],
    groups: [{
      bodies: Int32Array.of(0), start: { centre: up, velocity: zero }, end: null, wishes: [],
      phases: [{
        phase: 0, interval: { start: 0, end: 1 }, mass: 20,
        contacts: [{ at: sole, moves: null }], applied: [], inner: null,
        reaches: [{
          fixed, span: 1,
          middle: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients },
        }],
      }],
    }],
  });
  assert.equal(result.success, !fixed);
  if (!result.success)
    assert.ok(result.errors.some(({ kind, reason }) => kind === "undecided" && reason.includes("reach")));
  assert.ok(result.value.groups[0]!.masses[0]!.centre);
});

test.each([[1, 0.4], [-1, 0.75]] as const)("a carried rise of sign %i preserves the fixed reach through the recorded stance", (sign, peak) => {
  const times = Float64Array.of(0, peak - 0.1, peak, peak + 0.1, 1);
  const coefficients = new Float64Array(48);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 16, times[2]! - times[1]!, 0, 0, sign * 0.01, 0);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 28, times[3]! - times[2]!, sign * 0.01, 0, 0, 0);
  const middle = new Float64Array(12);
  middle[8] = -0.15;
  const movement = acceptStaged(AutoMovieKinematicsMassMovement.move({
    gravity: world.gravity, tolerance: world.tolerance, holds: [],
    groups: [{
      bodies: Int32Array.of(0), start: { centre: up, velocity: zero }, end: null,
      wishes: [{
        statement: 1, rank: 1, weight: 1, second: 0.5,
        along: [{ direction: { ...zero, z: 1 }, place: 0.05 }],
      }],
      phases: [{
        phase: 0, interval: { start: 0, end: 1 }, mass: 20,
        contacts: [{ at: sole, moves: null }], applied: [], inner: null,
        rise: { kind: "place", width: 3, times, coefficients },
        reaches: [{
          fixed: true, span: radius,
          middle: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: middle },
        }],
      }],
    }],
  }));
  const { centre, load } = movement.groups[0]!.masses[0]!;
  assert.ok(Math.abs(readVectorCurve(centre, 0.5, "right").z - 0.05) <= world.tolerance);
  const checks = Array.from(centre.times).flatMap((second, index) =>
    index ? [(centre.times[index - 1]! + second) / 2, second] : [second],
  );
  const missed: string[] = [];
  for (const t of [...checks, 0.633])
    for (const side of ["left", "right"] as const) {
      if ((t === 0 && side === "left") || (t === 1 && side === "right")) continue;
      const place = readVectorCurve(centre, t, side);
      if (excess(place) > world.tolerance) missed.push(`reach ${excess(place)} on the ${side} of ${t}`);
      const force = readVectorCurve(load!.force, t, side);
      const pressure = place.z - place.y * force.z / force.y;
      if (force.y <= 0 || Math.abs(pressure) > 0.1 + world.tolerance)
        missed.push(`pressure ${pressure} with lift ${force.y} on the ${side} of ${t}`);
    }
  assert.deepEqual(missed, []);
});

test("a stance trial that improves pressure can exceed reach between two admissible ends", () => {
  // The retained cubic from including all rise keys in the pressure fit.
  const begin = 0.625;
  const end = 0.6520833333333333;
  const read = record(20, {
    seconds: [begin, end],
    read: (second) => {
      const t = second - begin;
      const axis = (a: number, b: number, c: number, d: number) =>
        [a + t * (b + t * (c + t * d)), b + t * (2 * c + t * 3 * d)] as const;
      const [y, dy] = axis(0.9898255558771724, -0.005356030026064369, -0.08782902276262756, 1.0371097780491767);
      const [z, dz] = axis(0.05722643682779527, 0.034112565371937166, -0.16581667716033135, 0.18900330887978428);
      return { place: { x: 0, y, z }, rate: { x: 0, y: dy, z: dz } };
    },
  });
  assert.ok(excess(read(begin, "right").centre) < world.tolerance);
  assert.ok(excess(read(end, "left").centre) < world.tolerance);
  const trial = read(0.633, "right");
  assert.ok(trial.reserve > 0.01);
  assert.ok(excess(trial.centre) > world.tolerance + 0.000004);
  const coefficients = new Float64Array(12);
  coefficients[8] = -0.15;
  const found = checkMassReach(trial.recorded, {
    fixed: true, span: radius,
    middle: { kind: "place", width: 3, times: Float64Array.of(begin, end), coefficients },
  }, world);
  assert.ok(found !== undefined && found > begin && found < end);
  assert.ok(excess(read(found, "right").centre) > world.tolerance);
});

test("free root height allows the stance to meet its wish, reach and pressure together", () => {
  // With h = 1 - z/5 the squared reach excess is z(1.04z - 0.1).
  // Pressure is affine in z on each constant-acceleration interval.
  const seconds = [0, 0.125, 0.5, 0.75, 1];
  const read = record(20, {
    seconds,
    read: (second) => {
      let z = 0;
      let speed = 0;
      for (const [i, a] of [32 / 35, 0, -3 / 10, -11 / 70].entries()) {
        const dt = Math.min(second, seconds[i + 1]!) - seconds[i]!;
        if (dt <= 0) break;
        z += dt * (speed + a * dt / 2);
        speed += a * dt;
      }
      return { place: { x: 0, y: 1 - z / 5, z }, rate: { x: 0, y: -speed / 5, z: speed } };
    },
  });
  assert.ok(Math.abs(read(0.5, "right").centre.z - 0.05) < 1e-12);
  for (const t of [...seconds, 0.633])
    for (const side of ["left", "right"] as const) {
      if ((t === 0 && side === "left") || (t === 1 && side === "right")) continue;
      const { centre, reserve, force } = read(t, side);
      assert.ok(excess(centre) <= 1e-12 && reserve > 0.001);
      assert.ok(force.y > 196 && Math.abs(force.z) < 19);
    }
});

test("a wall can unload before release only after the held mass transfers over the feet at rest", () => {
  const feet = [-0.1, 0.1].flatMap((x) => [-0.058, 0.13].map((z) => ({ x, y: 0, z })))
    .map((corner, relation) => ({ ...sole, relation, friction: 0.62, corners: [corner] }));
  const wall = {
    ...sole, relation: 5, friction: 0.62, normal: { ...zero, z: 1 },
    corners: [-0.15, 0.15].flatMap((x) => [0.85, 0.95].map((y) => ({ x, y, z: -0.56 }))),
  };
  const back = { x: 0, y: 0.5975, z: -0.4769 };
  const front = { ...back, z: 0 };
  const held = support(back, zero, [...feet, wall]);
  assert.ok(held.loads!.at(-1)!.force.z > 0);
  const unloaded = [...feet, { ...wall, most: 0 }];
  assert.ok(support(back, zero, unloaded).reserve < 0);
  const ready = support(front, zero, unloaded);
  assert.ok(ready.reserve >= 0 && Math.abs(ready.loads!.at(-1)!.force.z) < 1e-6);
  assert.ok(support(front, zero, feet).reserve > 0);
});

test("a floor pose can miss its holds before the pressure leaves the support", () => {
  // With the joints held, each gap demands the opposite shift of the same root.
  const gaps = [-0.108056292, -0.055002, -0.026114, -0.028216, 0.015959, 0.032193];
  const reaches = gaps.map((gap) => {
    const coefficients = new Float64Array(12);
    coefficients[4] = -gap;
    return {
      fixed: false, span: world.tolerance,
      middle: { kind: "place" as const, width: 3 as const, times: Float64Array.of(1.1, 3.1), coefficients },
    };
  });
  for (const side of ["left", "right"] as const) {
    const [low, high] = reachedHeights(reaches, 2.7, side, zero, world.frame)!;
    assert.ok((low - high) / 2 + world.tolerance > 0.07012);
  }
  // Even an ideal projected support could carry the first load. A later
  // forward shift beyond the toe is a separate pressure failure.
  assert.ok(support(up, zero).reserve > 0);
  assert.ok(support({ ...up, z: 0.15 }, zero).reserve < 0);
});
