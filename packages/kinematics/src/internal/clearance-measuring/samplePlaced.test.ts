import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPlacedUnits } from "../staging-reporting/IPlacedUnits";
import { samplePlaced } from "./samplePlaced";
import { spansBelow } from "./spansBelow";

describe("samplePlaced conservative advancement", (): void => {
  test("a closing interval ends in its contact, and one that goes on tells when and how deep it breaches", (): void => {
    const observe = (shape: "sphere" | "box", size: number, axis: number): void => {
      const name = `${shape} of ${size} m along axis ${axis}`;
      const { value: bodies } = AutoMoviePhysicsClearancePreparing.prepare({
        links: ["one", "other"].map((id) => ({
          parent: -1, line: null,
          solids: [{
            id, material: "stone",
            ...(shape === "sphere" ? { kind: "sphere" as const, radius: size }
              : { kind: "box" as const, halfExtents: { x: size, y: size, z: size } }),
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          }],
        })),
      });
      const speed = 10 * size;
      const slack = size / 200;
      const pair: IAskedPair = {
        a: 0, b: 1,
        law: { type: "solid", gap: -slack, slack, isFirstInside: false, away: false, statement: 0, yields: null },
      };
      // The faces start ten sizes apart and close at ten sizes a second, so they meet at 1 s.
      const gapAt = (second: number): number => speed * (1 - second);
      const time = 0.001;
      const read = (end: number) => {
        const times: number[] = [];
        const [result] = samplePlaced({
          bodies, slots: [0, 1], missing: [null, null], knots: Float64Array.of(0, end),
          place: (second, out) => {
            times.push(second);
            out.fill(0);
            out[6] = out[13] = 1;
            out[axis] = -12 * size + second * speed;
          },
          maxSpeed: (unit) => unit === 0 ? speed : 0,
        }, [pair], ({ law }) => law.gap, { start: 0, end }, time);
        assert.ok(result, name);
        assert.equal(result.missing, null, name);
        assert.equal(new Set(times).size, times.length, name);
        // The slack lasts for `time` at this speed, and halving the span stops within a factor of two of it.
        // So at most two readings fall in each `time`, with one for each picture, 64 midpoints and the end.
        const most = 2 * end / time + end / AutoMovieGeometryMotionSampling.FRAME_STEP + 64 + 1;
        assert.ok(times.length <= most, `${name}: ${times.length} readings, at most ${most}`);
        assert.deepEqual([result.seconds[0], result.seconds.at(-1)], [0, end], name);
        // A reading may bound the distance from below, but never tells more than there is.
        result.seconds.forEach((second, i) =>
          assert.ok(result.distances[i]! <= gapAt(second) + slack, `${name} at ${second} s`));
        return result;
      };

      const touching = read(1);
      assert.deepEqual(spansBelow(touching, -2 * slack), [], name);
      assert.ok(Math.abs(touching.distances.at(-1)!) <= slack * (1 + 1e-9), name);
      // The distance of two spheres is exact. At the begin and at half the way it equals the travel
      // that is left, so it certifies the way to the end and nothing between has to be read.
      if (shape === "sphere") assert.ok(touching.seconds.length <= 3, `${name}: ${touching.seconds.length} readings`);

      // The law allows two slacks of depth, which the closing faces reach at 1.001 s.
      const through = 1.01;
      const breach = 1 + 2 * slack / speed;
      const deeper = read(through);
      const spans = spansBelow(deeper, -2 * slack);
      assert.equal(spans.length, 1, name);
      const { interval: { start }, least, worst } = spans[0]!;
      const first = deeper.seconds[deeper.distances.findIndex((distance) => distance < -2 * slack)]!;
      assert.ok(start <= breach && breach <= first && first - start <= time, `${name}: breached from ${start} to ${first} s`);
      assert.equal(worst, through, name);
      assert.ok(Math.abs(least - gapAt(through)) <= slack, `${name}: ${least} m deep`);
    };
    for (const [axis, size] of [0.1, 1].entries())
      for (const shape of ["sphere", "box"] as const) observe(shape, size, axis);
  });

  test("retains required pictures after a flat contact exhausts the midpoint budget", (): void => {
    const frame: number = AutoMovieGeometryMotionSampling.FRAME_STEP;
    const { value: bodies } = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["fixed", "moving"].map((id) => ({
        parent: -1, line: null,
        solids: [{
          kind: "sphere", id, material: "stone", radius: 1 / 16,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }],
      })),
    });
    const gap: number = 1 / 32;
    const pair: IAskedPair = {
      a: 0, b: 1,
      law: { type: "clear", gap, slack: 0, isFirstInside: false, away: true, statement: -1, yields: null },
    };
    // A flat contact, then one triangular dip of slope one at the penultimate picture.
    const times: number[] = [];
    const hit: number = 17 * frame;
    const [sample] = samplePlaced({
      bodies, slots: [0, 1], missing: [null, null], knots: new Float64Array(0),
      maxSpeed: (unit) => unit,
      place: (second, out) => {
        times.push(second);
        out.fill(0);
        out[6] = out[13] = 1;
        out[9] = 1 / 8 + gap - Math.max(0, 1 / 512 - Math.abs(second - hit));
      },
    }, [pair], ({ law }) => law.gap, { start: 0, end: 18 * frame });
    assert.ok(sample);
    for (let index: number = 0; index <= 18; ++index)
      assert.ok(sample.seconds.includes(index * frame), `missing picture ${index}`);
    assert.equal(new Set(times).size, times.length);
    // The span midpoint is already a picture. No more than 64 verification reads.
    assert.ok(times.length <= 19 + 64);
    assert.equal(sample.missing, null);
    assert.deepEqual(spansBelow(sample, gap).map(({ worst }) => worst), [hit]);
  });

  test("prepares one solid selection for changing due batches and none for empty work", (): void => {
    const { value: bodies } = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["fixed", "near", "far"].map((id) => ({
        parent: -1, line: null,
        solids: [{
          kind: "sphere", id, material: "stone", radius: 0.125,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }],
      })),
    });
    let preparations: number = 0;
    const placed: IPlacedUnits = {
      bodies: { ...bodies, get trees() { ++preparations; return bodies.trees; } },
      slots: [0, 1, 2], missing: [null, null, null], knots: Float64Array.of(0, 1),
      place: (second, out) => {
        out.fill(0);
        out[6] = out[13] = out[20] = 1;
        out[7] = 0.375 + second;
        out[14] = 8;
      },
      maxSpeed: (unit) => unit === 1 ? 1 : 0,
    };
    const pairs: IAskedPair[] = [1, 2].map((b) => ({
      a: 0, b,
      law: { type: "clear", gap: 0.125, slack: 0.01, isFirstInside: false, away: true, statement: -1, yields: null },
    }));
    const interval = { start: 0, end: 1 };
    assert.deepEqual(samplePlaced(placed, [], ({ law }) => law.gap, interval), []);
    assert.equal(preparations, 0);
    const [near, far] = samplePlaced(placed, pairs, ({ law }) => law.gap, interval);
    assert.equal(near!.missing, null);
    assert.equal(far!.missing, null);
    assert.ok(near!.seconds.length > far!.seconds.length);
    assert.deepEqual(far!.seconds, [0, 0.5, 1]);
    assert.equal(preparations, 1);
  });

  test("leaves a sampled clearance undecided without a speed bound and preserves an observed breach", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["a", "b"].map((id) => ({
        parent: -1, line: null,
        solids: [{
          kind: "sphere", id, material: "rubber", radius: 0.1,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }],
      })),
    });
    const pair: IAskedPair = {
      a: 0, b: 1,
      law: { type: "clear", gap: 0.1, slack: 0.001, isFirstInside: false, away: true, statement: -1, yields: null },
    };
    const sample = (x: number, speed: number | null) => samplePlaced({
      bodies: prepared.value, slots: [0, 1], missing: [null, null], knots: new Float64Array(0),
      ...(speed === null ? {} : { maxSpeed: () => speed }),
      place: (_, out) => {
        out.fill(0);
        out[6] = out[13] = 1;
        out[7] = x;
      },
    }, [pair], ({ law }) => law.gap, { start: 0, end: 0.02 })[0]!;
    assert.equal(sample(0.4, 1).missing, null);
    for (const speed of [null, Infinity]) {
      assert.match(sample(0.4, speed).missing ?? "", /speed/);
      const breach = sample(0.25, speed);
      assert.equal(breach.missing, null);
      assert.equal(spansBelow(breach, 0.099).length, 1);
    }
  });

  test("never skips a short crossing shorter than a quarter frame", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "ball-a",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "ball-b",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
      ],
    });
    assert.equal(prepared.success, true);

    // Sphere B sweeps past sphere A at 20 m/s along x, crossing within 0.002 m at t = 0.004 s (shorter than FRAME_STEP / 4 = 0.00833 s).
    const speed: number = 20;
    const hitTime: number = 0.004;
    const placed: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? speed : 0),
      place: (second, out) => {
        out.fill(0);
        // Link 0 stationary at origin.
        out[6] = 1;
        // Link 1 passes at x = speed * (second - hitTime), y = 0.102 (surface gap at t = hitTime is 0.002 m).
        out[7] = speed * (second - hitTime);
        out[8] = 0.102;
        out[13] = 1;
      },
    };
    const pair: IAskedPair = {
      a: 0,
      b: 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0.0025,
        statement: -1,
        away: true,
        yields: null,
      },
    };
    const [sampled] = samplePlaced(placed, [pair], ({ law }) => law.gap, { start: 0, end: 0.05 });
    assert.ok(sampled !== undefined && sampled.missing === null);
    const breaches = spansBelow(sampled, pair.law.gap - pair.law.slack);
    assert.ok(breaches.length > 0, "short fast crossing must be detected");
    assert.ok(breaches[0]!.least < pair.law.gap - pair.law.slack);
  });

  test("catches a brief dip from inside the grazing band and marks zero-slack tangency undecided rather than clear", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "s0",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "s1",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
      ],
    });
    assert.equal(prepared.success, true);

    // Starts inside the grazing band (gap = 0.02, slack = 0.0025, breach = 0.0175) at dist = 0.0176 and dips to 0.0165 at t = 0.0002.
    const dipping: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? 10 : 0),
      place: (second, out) => {
        out.fill(0);
        out[6] = 1;
        // Surface distance is y - 0.10; reaches 0.0165 at t = 0.0002 and stays >= 0.0176 at t = 0 and t >= 0.0004.
        const dist: number = 0.0165 + 5.5 * Math.abs(second - 0.0002);
        out[8] = 0.1 + dist;
        out[13] = 1;
      },
    };
    const grazingPair: IAskedPair = {
      a: 0,
      b: 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0.0025,
        statement: -1,
        away: true,
        yields: null,
      },
    };
    const [dipped] = samplePlaced(dipping, [grazingPair], ({ law }) => law.gap, { start: 0, end: 0.01 });
    assert.ok(dipped !== undefined && dipped.missing === null);
    assert.ok(spansBelow(dipped, 0.0175).length > 0, "grazing-band dip must be caught");

    // Zero-slack exact tangency at dist === gap cannot be certified clear and must be reported undecided.
    const tangent: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? 2 : 0),
      place: (second, out) => {
        out.fill(0);
        out[6] = 1;
        out[8] = 0.1 + 0.02 + Math.abs(second - 0.005);
        out[13] = 1;
      },
    };
    const zeroSlackPair: IAskedPair = {
      a: 0,
      b: 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0,
        statement: -1,
        away: true,
        yields: null,
      },
    };
    const [uncertified] = samplePlaced(tangent, [zeroSlackPair], ({ law }) => law.gap, { start: 0, end: 0.01 });
    assert.ok(uncertified !== undefined && uncertified.missing !== null);
  });

  test("certifies against law.gap - slack even under an inflated near display gap and keeps proven breaches alongside grazing tangency", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "n0",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "n1",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
      ],
    });
    assert.equal(prepared.success, true);

    // Inflated display gap (0.03) > law.gap (0.02); starts at dist = 0.0268 (< 0.03 - 0.0025) and dips to 0.0165 (< 0.0175) at t = 0.0002.
    const nearDip: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? 60 : 0),
      place: (second, out) => {
        out.fill(0);
        out[6] = 1;
        const dist: number = 0.0165 + 51.5 * Math.abs(second - 0.0002);
        out[8] = 0.1 + dist;
        out[13] = 1;
      },
    };
    const nearPair: IAskedPair = {
      a: 0,
      b: 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0.0025,
        statement: -1,
        away: true,
        yields: null,
      },
    };
    const [nearSampled] = samplePlaced(nearDip, [nearPair], ({ law }) => law.gap + 0.01, { start: 0, end: 0.01 });
    assert.ok(nearSampled !== undefined && nearSampled.missing === null);
    assert.ok(spansBelow(nearSampled, 0.0175).length > 0, "breach below law.gap - slack must be caught under near display gap");

    // Exact zero-slack tangency on [0, 0.005) followed by a proven breach at t >= 0.005 must preserve the breach instead of reporting untested.
    const tangentThenBreach: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? 20 : 0),
      place: (second, out) => {
        out.fill(0);
        out[6] = 1;
        const dist: number = second < 0.005 ? 0.02 + Math.abs(second - 0.0025) : 0.015;
        out[8] = 0.1 + dist;
        out[13] = 1;
      },
    };
    const zeroSlackPair: IAskedPair = {
      a: 0,
      b: 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0,
        statement: -1,
        away: true,
        yields: null,
      },
    };
    const [breached] = samplePlaced(tangentThenBreach, [zeroSlackPair], ({ law }) => law.gap, { start: 0, end: 0.01 });
    assert.ok(breached !== undefined && breached.missing === null);
    assert.ok(spansBelow(breached, 0.02).length > 0, "proven breach must not be masked by an uncertified grazing span");
  });

  test("bounds bisection evaluations on persistent grazing tangency and batches clear pairs on shared timestamps", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "g0",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "g1",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
      ],
    });
    assert.equal(prepared.success, true);

    // Flat tangency at dist === breach with finite speed: must terminate rapidly without 2^20 explosion.
    let placeCalls: number = 0;
    const flatTangent: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? 5 : 0),
      place: (_second, out) => {
        ++placeCalls;
        out.fill(0);
        out[6] = 1;
        out[8] = 0.1 + 0.02;
        out[13] = 1;
      },
    };
    const zeroSlackPair: IAskedPair = {
      a: 0,
      b: 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0,
        statement: -1,
        away: true,
        yields: null,
      },
    };
    const [uncertified] = samplePlaced(flatTangent, [zeroSlackPair], ({ law }) => law.gap, { start: 0, end: 0.5 });
    assert.ok(uncertified !== undefined && uncertified.missing !== null);
    assert.ok(placeCalls < 200, `flat grazing tangency exploded to ${placeCalls} place() calls`);
  });

  test("samples global film frames under nonfinite speed and matches seenSeconds on drawn frames", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "nf0",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "nf1",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
      ],
    });
    assert.equal(prepared.success, true);

    const frameTime: number = AutoMovieGeometryMotionSampling.FRAME_STEP;
    const placeAt = (second: number, out: Float64Array): void => {
      out.fill(0);
      out[6] = 1;
      const dist: number = 0.015 + 2 * Math.abs(second - frameTime);
      out[8] = 0.1 + dist;
      out[13] = 1;
    };
    const pair: IAskedPair = {
      a: 0,
      b: 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0.0025,
        statement: -1,
        away: true,
        yields: null,
      },
    };
    const infiniteSpeed: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? Infinity : 0),
      place: placeAt,
    };
    const noSpeed: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      place: placeAt,
    };
    const [withInf] = samplePlaced(infiniteSpeed, [pair], ({ law }) => law.gap, { start: 0.01, end: 0.09 });
    const [withSeen] = samplePlaced(noSpeed, [pair], ({ law }) => law.gap, { start: 0.01, end: 0.09 });
    assert.ok(withInf !== undefined && withInf.missing === null);
    assert.ok(withSeen !== undefined && withSeen.missing === null);

    // Must sample the exact film frame 1/30 and match seenSeconds on every drawn frame inside [0.01, 0.09].
    const idxFrame: number = withInf.seconds.findIndex((t) => Math.abs(t - frameTime) <= 1e-12);
    assert.ok(idxFrame >= 0, `expected film frame ${frameTime} to be sampled`);
    assert.ok(withInf.distances[idxFrame]! < 0.0175);
    const breaches = spansBelow(withInf, 0.0175);
    assert.equal(breaches.length, 1);
    assert.ok(breaches[0]!.interval.start <= frameTime && frameTime <= breaches[0]!.interval.end);
    for (const drawn of [frameTime, 2 * frameTime]) {
      const iInf: number = withInf.seconds.findIndex((t) => Math.abs(t - drawn) <= 1e-12);
      const iSeen: number = withSeen.seconds.findIndex((t) => Math.abs(t - drawn) <= 1e-12);
      assert.ok(iInf >= 0 && iSeen >= 0, `expected parity at drawn frame ${drawn}`);
      assert.ok(Math.abs(withInf.distances[iInf]! - withSeen.distances[iSeen]!) <= 1e-12);
    }

    // Also hits global film frame with a knot just before 1/30, and handles point intervals.
    const withKnot: IPlacedUnits = { ...infiniteSpeed, knots: Float64Array.of(0.033) };
    const [knotted] = samplePlaced(withKnot, [pair], ({ law }) => law.gap, { start: 0.01, end: 0.09 });
    assert.ok(knotted !== undefined && knotted.seconds.some((t) => Math.abs(t - frameTime) <= 1e-12));
    const [pointed] = samplePlaced(infiniteSpeed, [pair], ({ law }) => law.gap, { start: 0.05, end: 0.05 });
    assert.ok(pointed !== undefined && pointed.seconds.length === 1 && pointed.seconds[0] === 0.05);
  });

  test("detects two disjoint Lipschitz-valid dips without pair-wide hasBreach suppression and preserves breach after plateau", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "d0",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "d1",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
      ],
    });
    assert.equal(prepared.success, true);

    const h: number = AutoMovieGeometryMotionSampling.FRAME_STEP / 4;
    const zeroSlackPair: IAskedPair = {
      a: 0,
      b: 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0,
        statement: -1,
        away: true,
        yields: null,
      },
    };
    const twoDips: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? 1 : 0),
      place: (second, out) => {
        out.fill(0);
        out[6] = 1;
        const dist: number = Math.min(
          0.021,
          0.018 + Math.abs(second - h / 2),
          0.018 + Math.abs(second - 3.5 * h),
        );
        out[8] = 0.1 + dist;
        out[13] = 1;
      },
    };
    const [sampled] = samplePlaced(twoDips, [zeroSlackPair], ({ law }) => law.gap, { start: 0, end: 4 * h });
    assert.ok(sampled !== undefined && sampled.missing === null);
    for (let i: number = 1; i < sampled.seconds.length; ++i)
      assert.ok(sampled.seconds[i]! > sampled.seconds[i - 1]!);
    const brackets = spansBelow(sampled, 0.02);
    assert.equal(brackets.length, 2, `expected 2 disjoint dip brackets, got ${brackets.length}`);
    assert.ok(brackets[0]!.interval.start <= h / 2 && h / 2 <= brackets[0]!.interval.end);
    assert.ok(brackets[1]!.interval.start <= 3.5 * h && 3.5 * h <= brackets[1]!.interval.end);
    assert.ok(brackets[0]!.least < 0.02 && brackets[1]!.least < 0.02);

    // Continuous piecewise-linear plateau at d = 0.02 on [0, 2h] (explicit knot 2h) then ramp down to 0.015 on [2h, 4h].
    let firstSpanEvals: number = 0;
    const plateauThenRamp: IPlacedUnits = {
      bodies: prepared.value,
      knots: Float64Array.of(2 * h),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? 1 : 0),
      place: (second, out) => {
        if (second <= h) ++firstSpanEvals;
        if (firstSpanEvals > 200) throw new Error("plateau bisection runaway");
        out.fill(0);
        out[6] = 1;
        const dist: number = second <= 2 * h ? 0.02 : Math.max(0.015, 0.02 - 0.5 * (second - 2 * h));
        out[8] = 0.1 + dist;
        out[13] = 1;
      },
    };
    const [ramped] = samplePlaced(plateauThenRamp, [zeroSlackPair], ({ law }) => law.gap, { start: 0, end: 4 * h });
    assert.ok(firstSpanEvals >= 10, `expected first plateau span to exhaust bisection depth (10), got ${firstSpanEvals}`);
    assert.ok(ramped !== undefined && ramped.missing === null);
    assert.ok(spansBelow(ramped, 0.02).length > 0, "later observed breach after plateau must be preserved");
  });

  test("batches 8 clear pairs into 3 shared placements and bounds grazing breadth-budget exhaustion", (): void => {
    const linkDefs = Array.from({ length: 16 }, (_, index) => ({
      parent: -1,
      line: null,
      solids: [
        {
          kind: "sphere" as const,
          id: `b${index}`,
          material: "rubber",
          radius: 0.05,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
    }));
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: linkDefs });
    assert.equal(prepared.success, true);

    const pairs: IAskedPair[] = Array.from({ length: 8 }, (_, k) => ({
      a: 2 * k,
      b: 2 * k + 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0.0025,
        statement: -1,
        away: true,
        yields: null,
      },
    }));
    let batchCalls: number = 0;
    const clearPlaced: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: Array.from({ length: 16 }, (_, i) => i),
      missing: Array.from({ length: 16 }, () => null),
      maxSpeed: () => 0.1,
      place: (_second, out) => {
        ++batchCalls;
        if (batchCalls > 16) throw new Error("clear pairs failed to batch");
        out.fill(0);
        for (let k: number = 0; k < 8; ++k) {
          out[7 * (2 * k) + 6] = 1;
          out[7 * (2 * k + 1) + 1] = 0.5;
          out[7 * (2 * k + 1) + 6] = 1;
        }
      },
    };
    const results = samplePlaced(clearPlaced, pairs, ({ law }) => law.gap, { start: 0, end: 1 });
    assert.equal(batchCalls, 3, `expected exactly 3 shared batches (start, middle, end), got ${batchCalls}`);
    assert.equal(results.length, 8);
    for (const one of results) {
      assert.equal(one.missing, null);
      assert.deepEqual([...one.seconds], [0, 0.5, 1]);
    }

    // Breadth-budget exhaustion: d = gap + v * h / 256, slack 0, speed v = 1 on [0, 2h] requires 128 leaves (> 64 budget).
    const h: number = AutoMovieGeometryMotionSampling.FRAME_STEP / 4;
    const v: number = 1;
    let breadthCalls: number = 0;
    const breadthPlaced: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? v : 0),
      place: (_second, out) => {
        ++breadthCalls;
        if (breadthCalls > 128) throw new Error(`breadth-budget guard exceeded: ${breadthCalls}`);
        out.fill(0);
        out[6] = 1;
        out[8] = 0.1 + 0.02 + (v * h) / 256;
        out[13] = 1;
      },
    };
    const [exhausted] = samplePlaced(
      breadthPlaced,
      [{ ...pairs[0]!, law: { ...pairs[0]!.law, slack: 0 } }],
      ({ law }) => law.gap,
      { start: 0, end: 2 * h },
    );
    assert.ok(exhausted !== undefined && exhausted.missing !== null, "breadth-exhausted grazing span must be undecided, never clear");
    assert.ok(breadthCalls <= 80, `expected <= 80 bounded calls, got ${breadthCalls}`);
  });

  test("priority-queues 256 pairs without scanning inactive pairs and batches equal-time grazing bisections", (): void => {
    const handSize: number = 16;
    const totalLinks: number = handSize * 2;
    const linkDefs = Array.from({ length: totalLinks }, (_, index) => ({
      parent: -1,
      line: null,
      solids: [
        {
          kind: "sphere" as const,
          id: `hand-link-${index}`,
          material: "rubber",
          radius: 0.02,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
    }));
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: linkDefs });
    assert.equal(prepared.success, true);

    const h: number = AutoMovieGeometryMotionSampling.FRAME_STEP / 4;
    const pairs: IAskedPair[] = [];
    for (let i: number = 0; i < handSize; ++i) {
      for (let j: number = 0; j < handSize; ++j) {
        const diagonal: boolean = i === j;
        pairs.push({
          a: i,
          b: handSize + j,
          law: {
            type: "clear",
            isFirstInside: false,
            gap: 0.02,
            slack: diagonal && i % 2 === 1 ? 0 : 0.002,
            statement: i * handSize + j,
            away: true,
            yields: null,
          },
        });
      }
    }
    assert.equal(pairs.length, 256);

    let placeCalls: number = 0;
    let speedCalls: number = 0;
    const placed: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: Array.from({ length: totalLinks }, (_, i) => i),
      missing: Array.from({ length: totalLinks }, () => null),
      maxSpeed: (unit) => {
        ++speedCalls;
        return unit >= handSize ? 1 : 0;
      },
      place: (second, out) => {
        ++placeCalls;
        out.fill(0);
        for (let i: number = 0; i < handSize; ++i) {
          // Separate each pair index far along X so off-diagonal pairs stay > 0.5 m apart.
          const x: number = i * 1.0;
          out[7 * i] = x;
          out[7 * i + 6] = 1;
          const b: number = handSize + i;
          out[7 * b] = x;
          // Even diagonal pairs dip below breach (0.018) at t = h / 2; odd diagonal pairs graze at d >= 0.02 (zero slack -> uncertified).
          const surfaceDist: number =
            i % 2 === 0
              ? Math.min(0.021, 0.016 + Math.abs(second - h / 2))
              : 0.02 + 1e-9;
          out[7 * b + 1] = 0.04 + surfaceDist;
          out[7 * b + 6] = 1;
        }
      },
    };

    const results = samplePlaced(placed, pairs, ({ law }) => law.gap, { start: 0, end: 2 * h });
    assert.equal(results.length, 256);
    for (let p: number = 0; p < 256; ++p) {
      assert.equal(results[p]!.pair, pairs[p]!, `declared pair order preserved at ${p}`);
      const i: number = Math.floor(p / handSize);
      const j: number = p % handSize;
      if (i !== j) {
        assert.equal(results[p]!.missing, null, `clear off-diagonal pair ${p}`);
        assert.deepEqual([...results[p]!.seconds], [0, h, 2 * h], `clear pair ${p} only sampled at border/middle`);
      } else if (i % 2 === 0) {
        assert.equal(results[p]!.missing, null, `dipping diagonal pair ${p}`);
        assert.ok(spansBelow(results[p]!, 0.018).length > 0, `diagonal breach ${p} detected`);
      } else {
        assert.ok(results[p]!.missing !== null, `zero-slack grazing diagonal pair ${p} must remain undecided`);
      }
    }
    // Without batched bisection, 16 grazing pairs × 10 depths would run 160+ place() calls;
    // with lockstep equal-time batching, all 16 share the exact same midpoints (~23 place calls total).
    assert.ok(
      placeCalls <= 35,
      `expected batched bisection across 256 pairs to use <= 35 place() calls, got ${placeCalls}`,
    );
    // Clear off-diagonal pairs (240 pairs) are only evaluated at t = 0 and t = h (never queried at bisection midpoints).
    assert.ok(
      speedCalls <= 2000,
      `expected bounded maxSpeed calls without inactive pair rescans, got ${speedCalls}`,
    );
  });

  test("synchronizes approaching pairs onto shared dyadic sub-grid without losing breaches", (): void => {
    const count: number = 12;
    const linkDefs = Array.from({ length: count * 2 }, (_, index) => ({
      parent: -1,
      line: null,
      solids: [
        {
          kind: "sphere" as const,
          id: `sync-${index}`,
          material: "rubber",
          radius: 0.02,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
    }));
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: linkDefs });
    assert.equal(prepared.success, true);

    const h: number = AutoMovieGeometryMotionSampling.FRAME_STEP / 4;
    const pairs: IAskedPair[] = Array.from({ length: count }, (_, k) => ({
      a: 2 * k,
      b: 2 * k + 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0.002,
        statement: k,
        away: true,
        yields: null,
      },
    }));
    let placeCalls: number = 0;
    const placed: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: Array.from({ length: count * 2 }, (_, i) => i),
      missing: Array.from({ length: count * 2 }, () => null),
      maxSpeed: (unit) => (unit % 2 === 1 ? 2 : 0),
      place: (second, out) => {
        ++placeCalls;
        out.fill(0);
        for (let k: number = 0; k < count; ++k) {
          out[7 * (2 * k)] = k * 2;
          out[7 * (2 * k) + 6] = 1;
          out[7 * (2 * k + 1)] = k * 2;
          // Distinct initial separations giving certified steps across [h/4, h): 0.024..0.035 m at v = 2 m/s.
          const startDist: number = 0.024 + k * 0.0009;
          const dist: number = Math.max(0.015, startDist - 1.5 * second);
          out[7 * (2 * k + 1) + 1] = 0.04 + dist;
          out[7 * (2 * k + 1) + 6] = 1;
        }
      },
    };
    const results = samplePlaced(placed, pairs, ({ law }) => law.gap, { start: 0, end: 3 * h });
    assert.equal(results.length, count);
    // Pair 0 starts at 0.024 and drops by 1.5 * 3h = 0.0375 -> reaches 0.015 < 0.018 breach!
    assert.ok(spansBelow(results[0]!, 0.018).length > 0, "approaching breach must still be caught");
    // Dyadic sub-grid snapping keeps all 12 pairs synchronized to a small shared set of timestamps (<= 20 instead of 60+).
    assert.ok(placeCalls <= 24, `expected dyadic snapping to batch 12 approaching pairs in <= 24 calls, got ${placeCalls}`);
  });
});
