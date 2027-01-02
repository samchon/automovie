import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IMassLoad } from "./IMassLoad";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";
import { readLinkFrame } from "./readLinkFrame";
import { readMassCentre } from "./readMassCentre";
import { readMassLoad } from "./readMassLoad";
import { readMassParts } from "./readMassParts";
import { refuseMass } from "./refuseMass";

/** Reference implementation matching original readMassParts arithmetic line-for-line. */
function referenceReadMassParts(
  parts: readonly IMassPart[],
  placing: IBodyPlacing,
): IAutoMovieStagingResult<IMassReading> {
  const axes: readonly IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];
  const values: Float64Array = new Float64Array(12 * parts.length);
  const rates: Float64Array = new Float64Array(12 * parts.length);
  for (const [index, { body, link, at }] of parts.entries()) {
    const placed = placing.now(body);
    if (!placed.success) return placed;
    const { frames, velocities } = placed.value;
    const frame: IAutoMovieRigidTransform = readLinkFrame(frames, link);
    const [x, y, z, a, b, c] = velocities!.subarray(6 * link, 6 * link + 6);
    const turning: IAutoMovieVector3 = {
      x: a! / AutoMovieGeometryRotationOperations.RAD2DEG,
      y: b! / AutoMovieGeometryRotationOperations.RAD2DEG,
      z: c! / AutoMovieGeometryRotationOperations.RAD2DEG,
    };
    const part: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(frame)(at);
    const direct = AutoMovieGeometryRigidTransform.prepareDirection(part);
    const write = (place: number, value: IAutoMovieVector3, rate: IAutoMovieVector3): void => {
      values.set([value.x, value.y, value.z], 12 * index + place);
      rates.set([rate.x, rate.y, rate.z], 12 * index + place);
    };
    write(
      0,
      part.position,
      AutoMovieGeometryVector3.add(
        { x: x!, y: y!, z: z! },
        AutoMovieGeometryVector3.cross(turning, AutoMovieGeometryVector3.subtract(part.position, frame.position)),
      ),
    );
    for (const [axis, unit] of axes.entries()) {
      const direction: IAutoMovieVector3 = direct(unit);
      write(3 + 3 * axis, direction, AutoMovieGeometryVector3.cross(turning, direction));
    }
  }
  return { success: true, value: { values, rates } };
}

/** Reference implementation matching original readMassLoad arithmetic line-for-line. */
function referenceReadMassLoad(
  parts: readonly IMassPart[],
  gravity: IAutoMovieVector3,
  begin: IMassReading,
  finish: IMassReading,
  seconds: number,
  last: boolean,
): IMassLoad & { readonly centre: IAutoMovieVector3 } {
  const { values } = last ? finish : begin;
  const bends: Float64Array = begin.values.map((value, number) => {
    if (seconds === 0) return 0;
    const rise: number = (3 * (finish.values[number]! - value)) / seconds;
    const [leaves, comes]: readonly [number, number] = [
      begin.rates[number]!,
      finish.rates[number]!,
    ];
    return (
      (2 *
        (last
          ? leaves + 2 * comes - rise
          : rise - 2 * leaves - comes)) /
      seconds
    );
  });
  const mass: number = parts.reduce((sum, part) => sum + part.mass, 0);
  const none: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const centre: IAutoMovieVector3 = parts.reduce(
    (sum, part, index) =>
      AutoMovieGeometryVector3.addScaled(sum, vectorAt(values, 12 * index), part.mass / mass),
    none,
  );
  let [force, moment]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [none, none];
  for (const [index, { mass: own, spread }] of parts.entries()) {
    const at: number = 12 * index;
    const push: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.subtract(vectorAt(bends, at), gravity),
      own,
    );
    force = AutoMovieGeometryVector3.add(force, push);
    moment =
      AutoMovieGeometryVector3.add(moment, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(vectorAt(values, at), centre), push));
    for (const [axis, name] of (["x", "y", "z"] as const).entries())
      moment = AutoMovieGeometryVector3.addScaled(
        moment,
        AutoMovieGeometryVector3.cross(
          vectorAt(values, at + 3 + 3 * axis),
          vectorAt(bends, at + 3 + 3 * axis),
        ),
        spread[name],
      );
  }
  return { force, moment, centre };
}

function makeSweep(linkCount: number, seed: number): AutoMovieKinematicsTreeSweep.ISweep {
  const frames: Float64Array = new Float64Array(7 * linkCount);
  const velocities: Float64Array = new Float64Array(6 * linkCount);
  for (let l: number = 0; l < linkCount; ++l) {
    const k: number = seed * 17 + l + 1;
    const q = AutoMovieGeometryQuaternion.normalize({
      x: 0.13 * (k % 5) - 0.2,
      y: -0.17 * (k % 7) + 0.3,
      z: 0.11 * (k % 3) - 0.1,
      w: 0.85 + 0.03 * (k % 4),
    });
    frames[7 * l] = 0.25 * l - 0.1 * seed;
    frames[7 * l + 1] = 0.5 + 0.12 * l;
    frames[7 * l + 2] = -0.3 + 0.08 * seed;
    frames[7 * l + 3] = q.x;
    frames[7 * l + 4] = q.y;
    frames[7 * l + 5] = q.z;
    frames[7 * l + 6] = q.w;
    velocities[6 * l] = 0.4 - 0.05 * l;
    velocities[6 * l + 1] = -0.2 + 0.03 * seed;
    velocities[6 * l + 2] = 0.15 * ((l % 3) - 1);
    velocities[6 * l + 3] = 12.5 * ((l % 4) - 1.5);
    velocities[6 * l + 4] = -18.25 + 2.5 * l;
    velocities[6 * l + 5] = 7.75 - 1.25 * seed;
  }
  return { frames, velocities, derivatives: null, mass: null };
}

describe("Post-V8 Rank #5 readMassParts and readMassLoad guards", (): void => {
  test("zero duration keeps gravity alone and a short step bounds both translation and spin", () => {
    const zero = { x: 0, y: 0, z: 0 };
    const part: IMassPart = {
      body: 0, link: 0, mass: 2, spread: { x: 0, y: 1, z: 0 },
      at: { position: zero, rotation: { ...zero, w: 1 } },
    };
    const step = 2 ** -16;
    const unit = 64 * Number.EPSILON;
    const sample = (t: number): IMassReading => ({
      values: Float64Array.of(8 + 2 * t, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
      rates: Float64Array.of(2, 0, 0, 0, 0, 0, 0, 0, 4, 0, -4, 0),
    });
    const begin = sample(0);
    const end = sample(step);
    for (const last of [false, true]) {
      const still = readMassLoad([part], { ...zero, y: -8 }, begin, begin, 0, last);
      assert.deepEqual(still.force, { ...zero, y: 16 });
      assert.deepEqual(still.moment, zero);
      assert.deepEqual(still.rounding, { force: 16 * unit, moment: 0 });
      for (const middle of [undefined, { share: 0.5, rates: sample(step / 2).rates }]) {
        const moving = readMassLoad([part], zero, begin, end, step, last, middle);
        assert.deepEqual(moving.centre, { ...zero, x: last ? 8 + 2 * step : 8 });
        assert.deepEqual(moving.force, zero);
        assert.deepEqual(moving.moment, zero);
        // Rate error is ten rounding units per second, scaled by mass and twice the spread.
        assert.deepEqual(moving.rounding, { force: 40 * unit / step, moment: 80 * unit / step });
      }
    }
  });

  test("translation of a short uniform motion adds no force or moment", (): void => {
    const zero = { x: 0, y: 0, z: 0 };
    const gravity = { x: 0, y: -9.81, z: 0 };
    const mass: IMassPart = {
      body: 0, link: 0, mass: 20, spread: zero,
      at: { position: zero, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const sample = (origin: number, second: number): IMassReading => ({
      values: Float64Array.of(origin + second / 8, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
      rates: Float64Array.of(0.125, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    });
    const duration = 1 / 256;
    for (const origin of [0, 1099511627776]) {
      const drift = (t: number, acceleration: number): IMassReading => {
        const one = sample(origin, t);
        one.values[0] = origin + 0.1 * t + acceleration * t * t / 2;
        one.rates[0] = 0.1 + acceleration * t;
        return one;
      };
      for (const a of [0, 0.00005, 2]) for (const last of [false, true]) {
        const { force } = readMassLoad(
          [mass], gravity, drift(0, a), drift(duration, a), duration, last,
          { share: 0.5, rates: drift(duration / 2, a).rates },
        );
        assert.ok(Math.abs(force.x - 20 * a) < 1e-10);
        assert.equal(force.y, 20 * 9.81);
      }
    }
    const loads = [1e-9, 1 / 256].flatMap((duration) =>
      [0, 1, -2, 1099511627776].flatMap((origin) => [true, false].map((last) => {
        const { force, moment } = readMassLoad(
          [mass], gravity, sample(origin, 0), sample(origin, duration), duration, last,
        );
        return { force, moment };
      })),
    );
    assert.deepEqual(loads, loads.map(() => ({
      force: { x: 0, y: 20 * 9.81, z: 0 }, moment: zero,
    })));
    // An interior speed at a noncentral time distinguishes a real pulse
    // from rest when both endpoint readings are identical.
    const rest: IMassReading = { ...sample(1, 0), rates: new Float64Array(12) };
    const pulse = 1e-9;
    for (const share of [0.25, 0.5, 0.75]) {
      const rates = new Float64Array(12);
      rates[0] = 24 * pulse * share * (1 - share);
      for (const last of [false, true]) {
        const { force } = readMassLoad([mass], gravity, rest, rest, pulse, last, { share, rates });
        assert.ok(Math.abs(force.x - (last ? -480 : 480)) < 1e-10);
      }
    }
  });

  test("a body in free flight asks for no load, and the slightest push beyond rounding stays one", (): void => {
    const part: IMassPart = {
      body: 0, link: 0, mass: 20, spread: { x: 0, y: 0, z: 0 },
      at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const forces = [0.37, 1.13, 2.71].flatMap((begin) => [0.05, 1 / 60, 1e-5].flatMap((seconds) => {
      /** A throw with `push` newtons beside the weight along the first axis. */
      const sample = (second: number, push: number): IMassReading => {
        const bend: number = push / part.mass;
        return {
          values: Float64Array.of(0.3 + 1.7 * second + (bend * second * second) / 2, 4 + 3.1 * second - (9.81 * second * second) / 2, -0.7 * second, 1, 0, 0, 0, 1, 0, 0, 0, 1),
          rates: Float64Array.of(1.7 + bend * second, 3.1 - 9.81 * second, -0.7, 0, 0, 0, 0, 0, 0, 0, 0, 0),
        };
      };
      return [false, true].map((last) => [0, 1e-3].map((push) => readMassLoad(
        [part], { x: 0, y: -9.81, z: 0 }, sample(begin, push), sample(begin + seconds, push), seconds, last,
        { share: 0.5, rates: sample(begin + seconds / 2, push).rates },
      ).force));
    }));
    for (const [flown, pushed] of forces) {
      assert.deepEqual(flown, { x: 0, y: 0, z: 0 });
      assert.ok(Math.abs(pushed!.x - 1e-3) < 1e-6, `${pushed!.x} N`);
    }
  });

  test("rounding beside a real force and a real moment is none, and its bound is told", (): void => {
    const part: IMassPart = {
      body: 0, link: 0, mass: 20, spread: { x: 0.1, y: 0.2, z: 0.3 },
      at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const step: number = 1 / 64;
    // It gets faster along X by 2 m/s² and turns faster about X by 5 rad/s². Its rates along Z and about Y err by a digit.
    const sample = (second: number, off: number): IMassReading => ({
      values: Float64Array.of(second * second, 1, off, 1, 0, 0, 0, 1, 0, 0, 0, 1),
      rates: Float64Array.of(2 * second, 0, off, 0, 0, -off, 0, 0, 5 * second, 0, -5 * second, 0),
    });
    const { force, moment, rounding } = readMassLoad(
      [part], { x: 0, y: -9.81, z: 0 }, sample(0, 0), { ...sample(step, Number.EPSILON), values: sample(0, 0).values }, step, false,
      { share: 0.5, rates: sample(step / 2, 0).rates },
    );
    assert.ok(Math.abs(moment.x) > 0.1, `${moment.x} N m`);
    assert.ok(Math.abs(force.y) > 100, `${force.y} N`);
    assert.deepEqual([moment.y, force.z], [0, 0]);
    assert.ok(rounding!.force > 0 && rounding!.force < 1e-6 && rounding!.moment > 0 && rounding!.moment < 1e-6);
  });

  // A knot of the body beside a frame of the forces on it cuts a movement into such a part.
  test.each([1e-12, 1e-9])("places that round apart add no force to an even motion of %d seconds", (duration): void => {
    const zero = { x: 0, y: 0, z: 0 };
    const mass: IMassPart = {
      body: 0, link: 0, mass: 20, spread: zero,
      at: { position: zero, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const rates = Float64Array.of(8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    // The end is off by 64 units in the last place of a metre, as after a chain of links.
    const sample = (x: number): IMassReading => ({ values: Float64Array.of(x, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1), rates });
    for (const last of [false, true])
      assert.deepEqual(
        readMassLoad([mass], { x: 0, y: -9.81, z: 0 }, sample(1), sample(1 + 8 * duration + 64 * Number.EPSILON), duration, last, { share: 0.5, rates }).force,
        { x: 0, y: 20 * 9.81, z: 0 },
      );
  });

  test.each([8, 16])("a centre reads each of two bodies once across %i interleaved links", (size) => {
    const sweeps = [makeSweep(size, 1), makeSweep(size, 2)];
    const parts = Array.from({ length: size }, (_, link) => ({
      body: link % 2, link, mass: 1, spread: { x: 0, y: 0, z: 0 },
      at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }));
    const calls: number[] = [];
    const read: IBodyPlacing = {
      now: (body) => {
        calls.push(body);
        return { success: true, value: sweeps[body]! };
      },
      begun: (body) => ({ success: true, value: sweeps[body]! }),
    };
    const result = readMassCentre(parts, read);
    assert.ok(result.success);
    assert.deepEqual(calls, [0, 1]);
    const full = readMassParts(parts, read);
    assert.ok(full.success);
    const load = readMassLoad(parts, { x: 0, y: -1, z: 0 }, full.value, full.value, 0, false);
    assert.deepEqual(result.value, { centre: load.centre, mass: size });
  });

  test("hoists placing.now to B lookups for B bodies regardless of part count, preserves first-failure order, streams bends without 12P allocation, and matches reference Object.is-identically", (): void => {
    const bodyCount: number = 3;
    const partsPerBody: number = 16;
    const sweepsA = Array.from({ length: bodyCount }, (_, b) =>
      makeSweep(partsPerBody, b + 1),
    );
    const sweepsB = Array.from({ length: bodyCount }, (_, b) =>
      makeSweep(partsPerBody, b + 11),
    );

    // Interleaved body ordering (body 2, then 0, then 1, repeated) to test first-use order + map hoisting.
    const parts: IMassPart[] = [];
    const order: readonly number[] = [2, 0, 1];
    for (let l: number = 0; l < partsPerBody; ++l) {
      for (const b of order) {
        parts.push({
          body: b,
          link: l,
          mass: 1.5 + 0.25 * b + 0.1 * l,
          at: {
            position: { x: 0.04 * (l + 1), y: -0.02 * b, z: 0.03 * (l % 3) },
            rotation: AutoMovieGeometryQuaternion.normalize({ x: 0.05 * b, y: -0.07 * (l % 4), z: 0.03, w: 0.99 }),
          },
          spread: { x: 0.08 + 0.01 * l, y: 0.12 + 0.02 * b, z: 0.06 + 0.005 * l },
        });
      }
    }

    const calledBodies: number[] = [];
    const makePlacing = (
      sweeps: readonly AutoMovieKinematicsTreeSweep.ISweep[],
      record?: number[],
    ): IBodyPlacing => ({
      now: (body: number) => {
        if (record !== undefined) record.push(body);
        return { success: true, value: sweeps[body]! };
      },
      begun: (body: number) => ({ success: true, value: sweeps[body]! }),
    });

    const beginFast = readMassParts(parts, makePlacing(sweepsA, calledBodies));
    const beginRef = referenceReadMassParts(parts, makePlacing(sweepsA));
    assert.equal(beginFast.success, true);
    assert.equal(beginRef.success, true);
    assert.deepEqual(
      calledBodies,
      [2, 0, 1],
      "placing.now must be called once per distinct body in exact first-use order",
    );
    assert.equal(beginFast.value.values.length, beginRef.value.values.length);
    for (let i: number = 0; i < beginFast.value.values.length; ++i) {
      assert.equal(
        Object.is(beginFast.value.values[i], beginRef.value.values[i]),
        true,
        `values[${i}] mismatch`,
      );
      assert.equal(
        Object.is(beginFast.value.rates[i], beginRef.value.rates[i]),
        true,
        `rates[${i}] mismatch`,
      );
    }

    const finishFast = readMassParts(parts, makePlacing(sweepsB));
    const finishRef = referenceReadMassParts(parts, makePlacing(sweepsB));
    assert.equal(finishFast.success, true);
    assert.equal(finishRef.success, true);

    // Verify readMassLoad allocates zero 12P bend Float64Array and matches reference Object.is-identically.
    const gravity: IAutoMovieVector3 = { x: 0.1, y: -9.81, z: -0.05 };
    for (const [seconds, last] of [
      [0.02, false],
      [0.02, true],
      [0, false],
      [0, true],
    ] as const) {
      let mapCalls: number = 0;
      const origMap = beginFast.value.values.map;
      beginFast.value.values.map = ((...args: unknown[]) => {
        ++mapCalls;
        return (origMap as (...a: unknown[]) => Float64Array).apply(
          beginFast.value.values,
          args,
        );
      }) as Float64Array["map"];
      const fastLoad = readMassLoad(
        parts,
        gravity,
        beginFast.value,
        finishFast.value,
        seconds,
        last,
      );
      beginFast.value.values.map = origMap;
      assert.equal(mapCalls, 0, "readMassLoad must stream bends without 12P Float64Array.map allocation");

      const summed = referenceReadMassLoad(
        parts,
        gravity,
        beginRef.value,
        finishRef.value,
        seconds,
        last,
      );
      // Without an acceleration the weight alone acts, which turns nothing about the centre. The sum holds only rounding.
      const refLoad = seconds === 0 ? { ...summed, moment: { x: 0, y: 0, z: 0 } } : summed;
      for (const field of ["force", "moment", "centre"] as const) {
        for (const axis of ["x", "y", "z"] as const) {
          assert.equal(
            Object.is(fastLoad[field][axis], refLoad[field][axis]),
            true,
            `${field}.${axis} mismatch for seconds=${seconds}, last=${last}`,
          );
        }
      }
    }

    // Verify exact first-failure propagation order (body 0 fails before body 1 is ever queried).
    const failOrder: number[] = [];
    const failingPlacing: IBodyPlacing = {
      now: (body: number) => {
        failOrder.push(body);
        if (body === 0)
          return refuseMass("test", "missing", 0, "body 0", "missing 0", "fix 0");
        if (body === 1)
          return refuseMass("test", "missing", 1, "body 1", "missing 1", "fix 1");
        return { success: true, value: sweepsA[body]! };
      },
      begun: (body: number) => ({ success: true, value: sweepsA[body]! }),
    };
    const failedFast = readMassParts(parts, failingPlacing);
    const failedRef = referenceReadMassParts(parts, {
      now: (body: number) => {
        if (body === 0)
          return refuseMass("test", "missing", 0, "body 0", "missing 0", "fix 0");
        if (body === 1)
          return refuseMass("test", "missing", 1, "body 1", "missing 1", "fix 1");
        return { success: true, value: sweepsA[body]! };
      },
      begun: (body: number) => ({ success: true, value: sweepsA[body]! }),
    });
    assert.equal(failedFast.success, false);
    assert.equal(failedRef.success, false);
    assert.deepEqual(failOrder, [2, 0]);
    assert.deepEqual(failedFast.errors, failedRef.errors);
  });
});
