import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { boundUnilateralFall } from "./boundUnilateralFall";
import type { IMassCourse } from "./IMassCourse";
import { layMassTrack } from "./layMassTrack";
import { prepareLevelFrame } from "./prepareLevelFrame";

const zero = { x: 0, y: 0, z: 0 };
const up = { x: 0, y: 1, z: 0 };

describe("boundUnilateralFall unilateral vertical support acceleration bounds (#8517)", (): void => {
  test("eliminates negative unilateral support over the historical 1.063 ms closing span", (): void => {
    // Historical #8517 closing interval [0.498936740733, 0.5] (h = 0.001063259267 s),
    // g = 9.81 m/s^2, v0 = +0.00171717 m/s, deltaY = -7.895e-6 m -> raw endpoint a0 = -50.09 m/s^2 < -9.81!
    const t0 = 0.4;
    const t1 = 0.5 - 0.001063259267;
    const t2 = 0.5;
    const g = 9.81;
    const raw = [
      { second: t0, place: { x: 0, y: 1.0, z: 0 }, rate: { x: 0, y: 0, z: 0 } },
      { second: t1, place: { x: 0, y: 1.0 + 7.895e-6, z: 0 }, rate: { x: 0, y: 0.00171717, z: 0 }, passes: true },
      { second: t2, place: { x: 0, y: 1.0, z: 0 }, rate: { x: 0, y: -0.01179725, z: 0 } },
    ] as const;

    const fixed = boundUnilateralFall(raw, () => g, { pinStart: true, pinEnd: false });
    assert.equal(fixed.length, 3);
    // Timestamps and hard start/end positions remain exact.
    assert.equal(fixed[0]!.second, t0);
    assert.equal(fixed[1]!.second, t1);
    assert.equal(fixed[2]!.second, t2);
    assert.equal(fixed[0]!.place.y, 1.0);
    assert.equal(fixed[2]!.place.y, 1.0);

    // Verify a(t) >= -g EVERYWHERE on both cubic pieces!
    const buf = new Float64Array(4);
    for (let i = 0; i < fixed.length - 1; ++i) {
      const a = fixed[i]!;
      const b = fixed[i + 1]!;
      const h = b.second - a.second;
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(buf, 0, h, a.place.y, a.rate.y, b.place.y, b.rate.y);
      const a0 = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(buf, 0, 0);
      const a1 = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(buf, 0, h);
      assert.ok(a0 >= -g - 1e-6, `piece ${i} a0=${a0} < -${g}`);
      assert.ok(a1 >= -g - 1e-6, `piece ${i} a1=${a1} < -${g}`);
    }
  });

  test.each([false, true])("a free passing height moves just to the fixed-rate boundary in reverse=%s", (reverse) => {
    const a = { second: 0.49893674073275546, place: { ...zero, y: 1.2803687176397816 }, rate: { ...zero, y: 0.001717174481834086 } };
    const b = { second: 0.5, place: { ...zero, y: 1.2803608225663543 }, rate: { ...zero, y: 0.0009208187027482556 }, passes: true };
    const c = { second: 0.51, place: b.place, rate: zero };
    const keys = reverse
      ? [c, b, a].map((key) => ({ ...key, second: 1 - key.second, rate: { ...zero, y: -key.rate.y } }))
      : [a, b, c];
    const fixed = boundUnilateralFall(keys, () => 9.81);
    const rise = fixed[1]!.place.y - b.place.y;
    assert.ok(Math.abs(rise * 1e6 - 7.59023) < 0.00001, String(rise));
    assert.equal(fixed[0], keys[0]);
    assert.equal(fixed[2], keys[2]);
    assert.deepEqual(fixed.map(({ rate }) => rate), keys.map(({ rate }) => rate));
    assert.equal(boundUnilateralFall(fixed, () => 9.81), fixed);
    const hard = keys.map((key) => ({ ...key, passes: false }));
    assert.equal(boundUnilateralFall(hard, () => 9.81), hard);
  });

  test("preserves zero-g and already-feasible runs untouched", (): void => {
    const keys = [
      { second: 0, place: { x: 0, y: 1, z: 0 }, rate: { x: 0, y: 0.5, z: 0 } },
      { second: 0.01, place: { x: 0, y: 0.99, z: 0 }, rate: { x: 0, y: -1.5, z: 0 }, passes: true },
      { second: 0.02, place: { x: 0, y: 1, z: 0 }, rate: { x: 0, y: 0, z: 0 } },
    ] as const;
    // Unconstrained (zero-g / bilateral pull): returns identical reference
    assert.equal(boundUnilateralFall(keys, () => Infinity), keys);
    // Already feasible under generous cap
    const gentle = [
      { second: 0, place: { x: 0, y: 1, z: 0 }, rate: { x: 0, y: 0, z: 0 } },
      { second: 1, place: { x: 0, y: 1, z: 0 }, rate: { x: 0, y: 0, z: 0 } },
    ] as const;
    assert.equal(boundUnilateralFall(gentle, () => 9.81), gentle);
  });

  test("layMassTrack enforces unilateral vertical support on a real contact-borne run", (): void => {
    const start = { place: { x: 0, y: 1.0, z: 0 }, rate: zero };
    const end = { place: { x: 0, y: 1.0, z: 0 }, rate: zero };
    const course: IMassCourse = {
      base: null,
      start,
      end,
      wants: [
        { second: 0.45, weight: 1, rank: 0, along: [{ direction: up, place: 1.02 }] },
        { second: 0.495, weight: 1, rank: 0, along: [{ direction: up, place: 1.0 }] },
      ],
      stretches: [
        {
          begin: 0,
          end: 0.5,
          holders: [],
          law: "borne",
          pushes: [],
          joins: [],
          source: {
            phase: 0,
            interval: { start: 0, end: 0.5 },
            mass: 640,
            applied: [],
            inner: null,
            contacts: [
              {
                moves: null,
                at: {
                  relation: 0,
                  normal: up,
                  friction: 0.6,
                  most: null,
                  share: null,
                  force: null,
                  habit: null,
                  pull: null,
                  corners: [
                    { x: -0.5, y: 0, z: -0.8 },
                    { x: 0.5, y: 0, z: -0.8 },
                    { x: 0.5, y: 0, z: 0.8 },
                    { x: -0.5, y: 0, z: 0.8 },
                  ],
                },
              },
            ],
          },
        },
      ],
    };
    const levelTrack = {
      seconds: [0, 0.5],
      read: () => ({ place: zero, rate: zero }),
    };
    const track = layMassTrack(
      course,
      {
        frame: prepareLevelFrame(up),
        gravity: { x: 0, y: -9.81, z: 0 },
        fall: 9.81,
        tolerance: 1e-4,
        near: 1e-12,
        fine: 1e-12,
        close: 1e-6,
      },
      () => ({ place: zero, rate: zero }),
      levelTrack,
      [null],
      () => [],
      [[]],
    );
    // Check vertical acceleration across every emitted piece stays >= -9.81 m/s^2!
    const buf = new Float64Array(4);
    for (let i = 0; i < track.seconds.length - 1; ++i) {
      const tA = track.seconds[i]!;
      const tB = track.seconds[i + 1]!;
      const h = tB - tA;
      if (!(h > 1e-12)) continue;
      const pA = track.read(tA, "right");
      const pB = track.read(tB, "left");
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(buf, 0, h, pA.place.y, pA.rate.y, pB.place.y, pB.rate.y);
      const a0 = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(buf, 0, 0);
      const a1 = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(buf, 0, h);
      assert.ok(a0 >= -9.81 - 1e-3, `span [${tA}, ${tB}] a0=${a0} < -9.81`);
      assert.ok(a1 >= -9.81 - 1e-3, `span [${tA}, ${tB}] a1=${a1} < -9.81`);
    }
  });
});
