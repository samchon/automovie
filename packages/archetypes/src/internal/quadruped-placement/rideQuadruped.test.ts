import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreFilmTolerance, AutoMovieCorePhysics, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieQuaternion, IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeDog } from "../../animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypePony } from "../../animals/equine/AutoMovieArchetypePony";
import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import { readQuadrupedJoints } from "../quadruped-anatomy/readQuadrupedJoints";
import { speciesQuadrupedArchetype } from "../quadruped-anatomy/speciesQuadrupedArchetype";
import { ofQuadrupedGaitArchetype } from "../quadruped-gait/ofQuadrupedGaitArchetype";
import { planArchetypeTrajectoryTimed } from "../trajectory/planArchetypeTrajectoryTimed";
import { rideQuadruped } from "./rideQuadruped";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function sameRotation(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean {
  return Math.abs(a.x - b.x) <= 1e-12 && Math.abs(a.y - b.y) <= 1e-12 && Math.abs(a.z - b.z) <= 1e-12 && Math.abs(a.w - b.w) <= 1e-12;
}

describe("rideQuadruped", (): void => {
  const horse = requireArchetypeFixture(AutoMovieArchetypeHorse.create({}, 1));

  test("pins a trotting paw in world space and keeps both swing branches continuous", (): void => {
    const dog = requireArchetypeFixture(AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE }, 1));
    const ride = requireArchetypeFixture(AutoMovieArchetypeQuadruped.ride(dog, {
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 20 }],
      cruise: 2.69, startSpeed: 2.69, endSpeed: 2.69,
    }, "trot"));
    const support = ride.instants.filter(({ label }) => label === "supportKey");
    // The 570 ms stride has 210 ms hind and 230 ms fore support.
    // A diagonal landing already names the opposite pair's touchdown.
    for (const seconds of [0.105, 0.115, 0.21, 0.23, 0.39, 0.4])
      assert.ok(support.some(({ time }) => Math.abs(time - seconds) < 1e-12));
    assert.ok(!support.some(({ time }) => Math.abs(time - 0.285) < 1e-12));
    function read(seconds: number) {
      const placed = ride.at(seconds);
      const result = placed.articulation;
      assert.ok(result !== undefined);
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      assert.equal(placed.archetype, result.value);
      return { placement: placed.placement, rig: readQuadrupedJoints(result.value) };
    }
    // A turn of pi in one 30 Hz frame is already ambiguous under
    // shortest-arc interpolation. Check actual bar rotations as well.
    for (const [from, to] of [
      [0.01200508140027523, 0.0120058823376894],
      [0.062447089701890945, 0.062447890639305115],
      [0.2099902331829071, 0.20999999344348907],
      [0.22228378057479858, 0.22228392958641052],
      [0.22999998927116394, 0.23000021278858185],
      [0.28327053785324097, 0.2832707464694977],
    ] as const) {
      const start = read(from).rig.limbs;
      const end = read(to).rig.limbs;
      for (const id of ["leftFore", "rightFore", "leftHind", "rightHind"] as const)
        for (let i: number = 0; i < 4; ++i) {
          const a = AutoMovieCoreVector3.subtract(start[id][i + 1]!, start[id][i]!);
          const b = AutoMovieCoreVector3.subtract(end[id][i + 1]!, end[id][i]!);
          const turn = Math.atan2(a.y * b.z - a.z * b.y, a.y * b.y + a.z * b.z);
          assert.ok(Math.abs(turn) / (to - from) < 30 * Math.PI, `${id} at ${from} s`);
        }
    }
    const first = read(0.4);
    // A straightened two-bar chain has an unbounded inverse derivative.
    // The free diagonal pair has room for its resting bend even between
    // adjacent binary32 keys found by an adaptive curve exporter.
    const neutral = readQuadrupedJoints(dog).limbs;
    for (const t of [
      0.2099902331829071, 0.20999999344348907,
      0.22228378057479858, 0.22228392958641052,
      0.22999998927116394, 0.23000021278858185,
      0.28327053785324097, 0.2832707464694977,
    ]) {
      const current = read(t).rig.limbs;
      for (const id of ["leftHind", "rightFore"] as const) {
        const rest = neutral[id];
        const limb = current[id];
        const reach: number = AutoMovieCoreVector3.distance(rest[0]!, rest[2]!);
        assert.ok(AutoMovieCoreVector3.distance(limb[0]!, limb[2]!) <= reach + 1e-12, `${id} at ${t} s`);
      }
    }
    // The shoulder can also lock *during* stance. These adjacent export
    // intervals previously measured 1107 and 1653 radians per second.
    for (const seconds of [
      0.01200508140027523, 0.0120058823376894,
      0.062447089701890945, 0.062447890639305115,
    ]) {
      const points = read(seconds).rig.limbs.leftFore;
      const rest = neutral.leftFore;
      assert.ok(AutoMovieCoreVector3.distance(points[0]!, points[2]!) <=
        AutoMovieCoreVector3.distance(rest[0]!, rest[2]!) + 1e-12);
    }
    const timed = requireArchetypeFixture(planArchetypeTrajectoryTimed("dog", [
      { time: 0, x: 0, z: 0 },
      { time: 20 / 2.69, x: 0, z: 20 },
    ]));
    const byTime = requireArchetypeFixture(AutoMovieArchetypeQuadruped.ride(dog, timed, "trot"));
    for (const t of [0.4, 0.338172972, 0.23 + 1e-8, 0.23 - 1e-8, 0.2, 0]) {
      const timedSample = byTime.at(t).articulation;
      assert.ok(timedSample !== undefined);
      if (!timedSample.success) assert.fail(JSON.stringify(timedSample.errors));
      const timedRig = readQuadrupedJoints(timedSample.value);
      const expected = read(t).rig.limbs;
      for (const id of ["leftFore", "rightFore", "leftHind", "rightHind"] as const)
        for (const [index, point] of expected[id].entries())
          assert.ok(vclose(point, timedRig.limbs[id][index]!, 0.00025), `${id} at ${t} s`);
    }
    const touchdown = read(0).rig.limbs.leftFore;
    for (const seconds of [0.2, 0.15, 0.1, 0.05]) {
      const { placement, rig } = read(seconds);
      for (const index of [3, 4]) {
        const point = rig.limbs.leftFore[index]!;
        assert.ok(vclose({
          x: point.x, y: point.y, z: point.z + placement.translation.z,
        }, touchdown[index]!, 1e-9));
      }
    }
    // Adaptive export found transitions on successive left and right strides.
    // The 20 ns neighbourhood must remain inside the 0.25 mm position budget.
    for (const t of [0.208525553, 0.212229744, 0.242773956, 0.338172972, 0.51762993, 0.62317297, 0.80262994]) {
      const after = read(t + 1e-8).rig.limbs;
      const before = read(t - 1e-8).rig.limbs;
      for (const id of ["leftFore", "rightFore", "leftHind", "rightHind"] as const)
        for (const [index, point] of before[id].entries())
          assert.ok(vclose(point, after[id][index]!, 0.00025), `${id} at ${t} s`);
    }
    assert.deepEqual(read(0.4).rig.limbs, first.rig.limbs);
  });

  test("crosses the shoulder and carpal limits without skipping a fold", (): void => {
    const dog = requireArchetypeFixture(AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE }, 1));
    for (const [gait, speed, changes] of [
      ["walk", 0.9, [0.6916636, 0.69175645]],
      ["gallop", 4.34, [0.137485, 0.1375, 0.13958, 0.44076285, 0.57953512, 0.58125, 0.58189705]],
    ] as const) {
      const ride = requireArchetypeFixture(AutoMovieArchetypeQuadruped.ride(dog, {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 20 }],
        cruise: speed, startSpeed: speed, endSpeed: speed,
      }, gait));
      function read(seconds: number) {
        const result = ride.at(seconds).articulation;
        assert.ok(result !== undefined);
        if (!result.success) assert.fail(JSON.stringify(result.errors));
        return readQuadrupedJoints(result.value).limbs;
      }
      for (const t of changes) {
        const after = read(t + 1e-7);
        const before = read(t - 1e-7);
        for (const id of ["leftFore", "rightFore"] as const)
          for (const [index, point] of before[id].entries())
            assert.ok(vclose(point, after[id][index]!, 0.00025), `${id} at ${t} s`);
      }
    }
  });

  test("keeps all three planted feet fixed across a gallop support transfer", () => {
    for (const [kind, speed, transfers] of [
      ["pony", 7.635158948830932, [0.3861037745696909]],
      ["donkey", 6.930883553442412, [0.34489769078670435, 0.6758802191683833]],
    ] as const) {
      const animal = requireArchetypeFixture(AutoMovieArchetypeQuadruped.create({ kind }, 1));
      const ride = requireArchetypeFixture(AutoMovieArchetypeQuadruped.ride(animal, {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 5 }],
        cruise: speed, startSpeed: speed, endSpeed: speed,
      }, "gallop"));
      function planted(time: number) {
        const sample = ride.at(time);
        const result = sample.articulation;
        assert.ok(result !== undefined);
        if (!result.success) assert.fail(JSON.stringify(result.errors));
        assert.equal(sample.archetype, result.value);
        const { limbs } = readQuadrupedJoints(result.value);
        return (["leftFore", "rightFore", "leftHind"] as const).map((id) =>
          AutoMovieCoreVector3.add(limbs[id][4]!, sample.placement.translation));
      }
      for (const middle of transfers) {
        const reference = planted(middle);
        for (const delta of [0.003, -0.003, 0.001, -0.001, 0])
          for (const [index, point] of planted(middle + delta).entries())
            assert.ok(vclose(point, reference[index]!, 1e-9), `${kind} at ${middle + delta} s`);
      }
    }
  });

  test("keeps the displayed gallop rotations unambiguous within the exported contact intervals", () => {
    // Binary32 key times from the sampled export. Each part is a child
    // of the model, so a tibia-relative angle would miss the cannon rate.
    const failures: string[] = [];
    for (const [kind, speed, times] of [
      ["pony", 7.635158948830932, [
        [0.2864270508289337, 0.28707289695739746],
      ]],
      ["donkey", 6.930883553442412, [
        [0.3431583046913147, 0.3437380790710449],
        [0.3437380790710449, 0.34489768743515015],
        [0.34489768743515015, 0.34547749161720276],
        [0.34547749161720276, 0.34605729579925537],
        [0.3493911325931549, 0.34953609108924866],
      ]],
    ] as const) {
      const animal = requireArchetypeFixture(AutoMovieArchetypeQuadruped.create({ kind }, 1));
      const ride = requireArchetypeFixture(AutoMovieArchetypeQuadruped.ride(animal, {
        start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "straight", length: 5 }],
        cruise: speed, startSpeed: speed, endSpeed: speed,
      }, "gallop"));
      function rotations(t: number): IAutoMovieQuaternion[] {
        const sample = ride.at(t);
        const result = sample.articulation;
        assert.ok(result !== undefined);
        if (!result.success) assert.fail(JSON.stringify(result.errors));
        assert.equal(result.value, sample.archetype);
        return result.value.parts.map((part) => part.transform!.rotation);
      }
      for (const [start, end] of times) {
        let after = rotations(end);
        let peak: number = 0;
        const step: number = (end - start) / 16;
        for (let i: number = 15; i >= 0; --i) {
          const before = rotations(start + i * step);
          for (const [index, a] of before.entries()) {
            const b: IAutoMovieQuaternion = after[index]!;
            const sign: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1;
            const chord: number = Math.hypot(a.x - sign * b.x, a.y - sign * b.y, a.z - sign * b.z, a.w - sign * b.w);
            peak = Math.max(peak, 4 * Math.asin(chord / 2) / step);
          }
          after = before;
        }
        if (!(peak < 30 * Math.PI)) failures.push(`${kind} at ${start} s reached ${peak} rad/s`);
      }
    }
    assert.deepEqual(failures, []);
  });

  test("keeps the loaded forelimb reachable when airborne targets compete for the body shift", () => {
    for (const [animal, speed, gait, time] of [
      [requireArchetypeFixture(AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE }, 1)), 2.69, "trot", 0.21499999999999986],
      [requireArchetypeFixture(AutoMovieArchetypeQuadruped.create({ kind: "donkey" }, 1)), 6.930883553442412, "canter", 0.011647657041061635],
      [requireArchetypeFixture(AutoMovieArchetypeQuadruped.create({ kind: "donkey" }, 1)), 7.364063775532562, "canter", 0.010421187341589092],
    ] as const) {
      const ride = requireArchetypeFixture(AutoMovieArchetypeQuadruped.ride(animal, {
        start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "straight", length: 5 }],
        cruise: speed, startSpeed: speed, endSpeed: speed,
      }, gait));
      const sample = ride.at(time);
      assert.ok(sample.articulation?.success);
      assert.equal(sample.archetype, sample.articulation.value);
    }
  });

  test("follows the same carpal branch through overlapping stance and a slide stop", () => {
    const slide = requireArchetypeFixture(AutoMovieArchetypeQuadruped.ride(horse, {
      start: { x: 0, z: 0, heading: 0 },
      legs: [{
        kind: "straight", length: 10,
        equineFootwork: { kind: "slide-stop", duration: 1.5, entry: 0.5, advance: 0.3 },
      }],
      cruise: 2, acceleration: 1, deceleration: 1,
    }, "walk"));
    assert.ok(slide.instants.some(({ label, time }) => label === "slideStopContact" && time === 6));
    for (const [gait, times] of [
      ["walk", [0.56333845, 1.23606547, 1.81835621, 5.5, 6]],
      ["canter", [0.02058729]],
      ["gallop", [0.22055087, 0.505367385, 0.9870272, 1.468687]],
    ] as const) {
      const ride = gait === "walk" ? slide : requireArchetypeFixture(AutoMovieArchetypeQuadruped.ride(horse, {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 20 }],
        cruise: 8, startSpeed: 8, endSpeed: 8,
      }, gait));
      function read(time: number) {
        const result = ride.at(time).articulation;
        assert.ok(result !== undefined);
        if (!result.success) assert.fail(JSON.stringify(result.errors));
        return readQuadrupedJoints(result.value).limbs;
      }
      for (const t of times) {
        // Quartering the interval quarters a differentiable displacement.
        // A finite jump instead stays constant and a reach cusp halves it.
        function distance(h: number): number {
          const before = read(t - h);
          const after = read(t + h);
          let greatest: number = 0;
          for (const limb of ["leftFore", "rightFore", "leftHind", "rightHind"] as const)
            for (const [i, point] of before[limb].entries())
              greatest = Math.max(greatest, AutoMovieCoreVector3.distance(point, after[limb][i]!));
          return greatest;
        }
        assert.ok(distance(1e-7) < distance(4e-7) / 2, `${gait} at ${t} s`);
      }
    }
  });

  test("bounds the fastest carpal displacement under repeated time subdivision", () => {
    const pony = requireArchetypeFixture(AutoMovieArchetypePony.create({}, 1));
    for (const [animal, speed, gait, startFrame] of [
      [pony, 2, "walk", 20],
      [horse, 8, "canter", 4],
      [horse, 8, "gallop", 236],
    ] as const) {
      const ride = requireArchetypeFixture(AutoMovieArchetypeQuadruped.ride(animal, {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 20 }],
        cruise: speed, startSpeed: speed, endSpeed: speed,
      }, gait));
      function point(t: number) {
        const pose = ride.at(t).articulation;
        assert.ok(pose !== undefined);
        if (!pose.success) assert.fail(JSON.stringify(pose.errors));
        return readQuadrupedJoints(pose.value).limbs.rightFore[2]!;
      }
      // Find the largest change over a stance transition, then follow
      // its faster half. A jump survives subdivision at its original size.
      const distance = AutoMovieCoreVector3.distance;
      let left = startFrame / 480;
      let right = left;
      let maximum: number = 0;
      let a = point(left);
      for (let i: number = 1; i <= 12; ++i) {
        const b = point((startFrame + i) / 480);
        const d = distance(a, b);
        if (d > maximum) {
          maximum = d;
          left = (startFrame + i - 1) / 480;
          right = (startFrame + i) / 480;
        }
        a = b;
      }
      a = point(left);
      let b = point(right);
      for (let i: number = 0; i < 16; ++i) {
        const middle: number = (left + right) / 2;
        const p = point(middle);
        if (distance(a, p) > distance(p, b)) {
          right = middle;
          b = p;
        } else {
          left = middle;
          a = p;
        }
      }
      // Even a square-root reach cusp retains 1/256 of its displacement.
      assert.ok(distance(a, b) < maximum / 256, `${gait} at ${left} s`);
    }
  });

  test("keeps equine support between events when the elbow cannot straighten", (): void => {
    for (const [gait, speed, times] of [
      ["walk", 2, [0, 0.0124665953724239, 0.0249331907448478, 0.0498663814896956]],
      ["gallop", 8, [0.4895824899485642, 0.497505164761317, 0.5]],
    ] as const) {
      const ride = requireArchetypeFixture(AutoMovieArchetypeQuadruped.ride(horse, {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 20 }],
        cruise: speed, startSpeed: speed, endSpeed: speed,
      }, gait));
      let planted: number | undefined;
      for (const time of times) {
        const sample = ride.at(time);
        const result = sample.articulation;
        assert.ok(result !== undefined);
        if (!result.success) assert.fail(JSON.stringify(result.errors));
        const tip = readQuadrupedJoints(result.value).limbs.leftFore[4]!;
        const z: number = tip.z + sample.placement.translation.z;
        planted ??= z;
        assert.ok(Math.abs(z - planted) < 1e-9, gait);
      }
    }
  });

  test("returns the source carriage finding before reading the malformed rig", (): void => {
    const absent = "rightHindCannon";
    const incomplete = horse.reposed(horse.parts.filter((part) => part.id !== absent));
    const route = requireArchetypeFixture(planArchetypeTrajectoryTimed("horse", [
      { time: 0, x: 0, z: 0 }, { time: 3, x: 0, z: 6 },
    ]));
    const refused = AutoMovieArchetypeQuadruped.ride(incomplete, route, "walk");
    assert.ok(!refused.success);
    assert.equal(refused.value, null);
    assert.deepEqual(refused.errors.map(({ path, value }) => [path, value]), [["$input.animal.parts", absent]]);
  });

  test("reads the same at a second however its seconds are read", (): void => {
    // A 3.6 m/s trot down a 6 s timed trajectory: placement, seat and stirrups, and every posed part.
    const ride = requireArchetypeFixture(rideQuadruped(
      horse,
      requireArchetypeFixture(planArchetypeTrajectoryTimed("horse", [
        { time: 0, x: 0, z: 0 },
        { time: 6, x: 0, z: 21.6 },
      ])),
      "trot",
    ));
    for (let frame: number = 0; frame <= 6 * 24; frame++) {
      const { articulation } = ride.at(frame / 24);
      assert.ok(articulation);
      if (!articulation.success)
        assert.fail(`frame ${frame}: ${JSON.stringify(articulation.errors)}`);
    }
    const contacts = ["seat", "leftStirrup", "rightStirrup"] as const;
    const seconds: number[] = Array.from({ length: 19 }, (_: unknown, i: number): number => i / 3);
    function reading(at: number, modelFirst: boolean): IAutoMovieTransform[] {
      const model: IAutoMovieTransform[] = [];
      const parts = (): void => {
        for (const part of ride.at(at).archetype.parts)
          if (part.transform !== null) model.push(part.transform);
      };
      if (modelFirst) parts();
      const frames: IAutoMovieTransform[] = [ride.at(at).placement, ...contacts.map((id) => ride.frame(id, at))];
      if (!modelFirst) parts();
      return [...frames, ...model];
    }
    const first: IAutoMovieTransform[][] = seconds.map((at: number): IAutoMovieTransform[] => reading(at, false));
    // Reversed, then a fixed shuffle with each second twice (7 is coprime to 19), the model read first.
    const orders: [number[], boolean][] = [
      [seconds.map((_: number, i: number): number => seconds.length - 1 - i), false],
      [[...seconds, ...seconds].map((_: number, i: number): number => (i * 7) % seconds.length), true],
    ];
    for (const [order, modelFirst] of orders)
      for (const k of order) {
        const at: number | undefined = seconds[k];
        const expected: IAutoMovieTransform[] | undefined = first[k];
        assert.ok(at !== undefined && expected !== undefined);
        const again: IAutoMovieTransform[] = reading(at, modelFirst);
        assert.equal(again.length, expected.length);
        again.forEach((frame: IAutoMovieTransform, j: number): void => {
          const was: IAutoMovieTransform | undefined = expected[j];
          assert.ok(was !== undefined);
          assert.ok(vclose(frame.translation, was.translation, 1e-12) && sameRotation(frame.rotation, was.rotation), `${at} s, frame ${j}`);
        });
      }
  });

  test("swings a cantering hind to its gait's lift mid-swing, and never throws the leading hind up", (): void => {
    // A left-lead canter at 6 m/s for 6 s; each hind pastern's lowest point at 240 Hz.
    const species = speciesQuadrupedArchetype(horse);
    const withers: number = horse.dimensions.withersHeight ?? Number.NaN;
    const lift: number = ofQuadrupedGaitArchetype(species, "canter").lift.hind * withers;
    const ride = requireArchetypeFixture(rideQuadruped(
      horse,
      requireArchetypeFixture(planArchetypeTrajectoryTimed("horse", [
        { time: 0, x: 0, z: 0 },
        { time: 6, x: 0, z: 36 },
      ])),
      "canter",
    ));
    const heights: Record<"leftHindPastern" | "rightHindPastern", { seconds: number; y: number }[]> = {
      leftHindPastern: [],
      rightHindPastern: [],
    };
    for (let i: number = 0; i <= 6 * 240; ++i) {
      const seconds: number = i / 240;
      const at = ride.at(seconds);
      const articulation: typeof at.articulation = at.articulation;
      assert.ok(articulation !== undefined);
      const posed: typeof at.archetype = requireArchetypeFixture(articulation);
      const placement = { position: at.placement.translation, rotation: at.placement.rotation };
      for (const shape of posed.shapes())
        if (shape.id === "leftHindPastern" || shape.id === "rightHindPastern")
          heights[shape.id].push({ seconds, y: AutoMovieCorePhysics.preparePhysicalShapeBounds(shape)(placement).min.y });
    }
    // The swings: runs above the stance's ground by more than a planted foot's slip, the last cut by the take's end.
    function apexes(rows: readonly { seconds: number; y: number }[]): { height: number; share: number }[] {
      const ground: number = Math.min(...rows.map((row): number => row.y));
      const found: { height: number; share: number }[] = [];
      let start: number = -1;
      rows.forEach((row, k: number): void => {
        const up: boolean = row.y > ground + AutoMovieCoreFilmTolerance.SLIP;
        if (up && start < 0) start = k;
        if (!up && start > 0) {
          const run = rows.slice(start, k);
          const apex = run.reduce((best, each) => (each.y > best.y ? each : best));
          const from = rows[start];
          assert.ok(from !== undefined);
          found.push({ height: apex.y - ground, share: (apex.seconds - from.seconds) / (row.seconds - from.seconds) });
        }
        if (!up) start = -1;
      });
      return found.slice(0, -1);
    }
    const trailing = apexes(heights.rightHindPastern);
    const leading = apexes(heights.leftHindPastern);
    assert.ok(trailing.length >= 4 && leading.length >= 4, `${trailing.length} and ${leading.length} swings`);
    for (const swing of trailing) {
      assert.ok(swing.share >= 0.4 && swing.share <= 0.6, `trailing apex at ${swing.share}`);
      assert.ok(Math.abs(swing.height - lift) <= AutoMovieCoreFilmTolerance.SLIP, `trailing apex ${swing.height} m`);
    }
    const highest: number = Math.max(...trailing.map((swing): number => swing.height));
    for (const swing of leading) assert.ok(swing.height <= highest + lift / 5, `leading apex ${swing.height} m`);
  });

  test("refuses the backward rein-back as a forward gait, on the ride's gait or on the leg that names it", (): void => {
    const trajectory = {
      start: { x: 0, z: 0, heading: 0 },
      cruise: 0.6,
      startSpeed: 0,
      endSpeed: 0,
      acceleration: 0.5,
      deceleration: 0.5,
      startFromStanding: true,
      legs: [{ kind: "straight", length: 4 }],
    } satisfies AutoMovieArchetypeQuadruped.IRideTrajectory;
    const full = rideQuadruped(horse, trajectory, "reinBack");
    assert.ok(!full.success);
    assert.equal(full.value, null);
    assert.equal(full.errors[0]?.axis, "gait");
    const leg = rideQuadruped(horse, { ...trajectory, legs: [{ kind: "straight", length: 4, gait: "reinBack" }] });
    assert.ok(!leg.success);
    assert.equal(leg.value, null);
    assert.equal(leg.errors[0]?.axis, "legs[0].gait");
  });
});
