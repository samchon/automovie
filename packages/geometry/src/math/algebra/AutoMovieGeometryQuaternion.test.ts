import { AutoMovieGeometryQuaternion } from "./AutoMovieGeometryQuaternion";
import { qclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { makeRng } from "../../internal/test/engine/makeRng";
import { randomUnitQuaternion } from "../../internal/test/engine/randomUnitQuaternion";

const identity = q(0, 0, 0, 1);
const tolerance = 1e-12;

describe("quaternion algebra", () => {
  test("axis-angle vectors resolve tiny angles, small-angle boundaries and huge turns", () => {
    const boundary = 2 * Math.sqrt(1e-5);
    for (const angle of [1e-200, boundary * (1 - Number.EPSILON), boundary,
      boundary * (1 + Number.EPSILON), -Math.PI]) {
      const result = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: angle, z: 0 });
      assert.ok(Math.abs(result.y - Math.sin(angle / 2)) <= Math.abs(angle) * Number.EPSILON);
      assert.ok(Math.abs(result.w - Math.cos(angle / 2)) <= Number.EPSILON);
    }
    const h = Number.MAX_VALUE;
    const q = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: h, y: -h, z: h });
    assert.equal(q.x, -q.y);
    assert.equal(q.x, q.z);
    assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) <= 4 * Number.EPSILON);
  });

  test("copies the four components and measures the half-turn cosine with a dot product", () => {
    const value = AutoMovieGeometryQuaternion.create(1, 2, 3, 4);
    assert.deepEqual(value, q(1, 2, 3, 4));
    const copy = AutoMovieGeometryQuaternion.copy(value);
    assert.notEqual(copy, value);
    assert.deepEqual(copy, value);
    near(AutoMovieGeometryQuaternion.dot(AutoMovieGeometryQuaternion.identity(), axisTurn("y", 60)), Math.sqrt(3) / 2);
  });

  test("multiplies directed axis products and composes rotations in order", () => {
    const i = q(1, 0, 0, 0);
    const j = q(0, 1, 0, 0);
    const k = q(0, 0, 1, 0);
    quaternionNear(AutoMovieGeometryQuaternion.multiply(i, j), k);
    quaternionNear(AutoMovieGeometryQuaternion.multiply(j, i), q(0, 0, -1, 0));
    quaternionNear(AutoMovieGeometryQuaternion.multiply(i, i), q(0, 0, 0, -1));
    const y90 = axisTurn("y", 90);
    quaternionNear(AutoMovieGeometryQuaternion.multiply(y90, identity), y90);
    quaternionNear(AutoMovieGeometryQuaternion.multiply(identity, y90), y90);
    quaternionNear(AutoMovieGeometryQuaternion.multiply(y90, y90), j);
    quaternionNear(AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.multiply(i, j), k), q(0, 0, 0, -1));
    quaternionNear(AutoMovieGeometryQuaternion.multiply(i, AutoMovieGeometryQuaternion.multiply(j, k)), q(0, 0, 0, -1));
  });

  test("normalizes and inverts scaled quaternions including extreme finite values", () => {
    const length = Math.sqrt(30);
    quaternionNear(AutoMovieGeometryQuaternion.normalize(q(1, 2, 3, 4)), q(1 / length, 2 / length, 3 / length, 4 / length));
    quaternionNear(AutoMovieGeometryQuaternion.inverse(q(1, 2, 3, 4)), q(-1 / length, -2 / length, -3 / length, 4 / length));
    for (const scale of [Number.MIN_VALUE, 2 ** -600, 2 ** 600]) {
      quaternionNear(AutoMovieGeometryQuaternion.normalize(q(scale, scale, scale, scale)), q(0.5, 0.5, 0.5, 0.5));
      quaternionNear(AutoMovieGeometryQuaternion.inverse(q(scale, 0, 0, 0)), q(-1, 0, 0, 0));
      quaternionNear(AutoMovieGeometryQuaternion.normalize(q(scale, 0, 0, 0)), q(1, 0, 0, 0));
    }
    assert.deepEqual(AutoMovieGeometryQuaternion.normalize(q(0, 0, 0, 0)), identity);
    assert.deepEqual(AutoMovieGeometryQuaternion.inverse(q(0, 0, 0, 0)), identity);
  });

  test("keeps products and arcs unit, endpoints exact and products associative over seeded rotations", () => {
    // A fixed seed replays the same 256 triples of unit rotations.
    const rng = makeRng(0x51ed7a17);
    for (let index = 0; index < 256; ++index) {
      const a = randomUnitQuaternion(rng);
      const b = randomUnitQuaternion(rng);
      const c = randomUnitQuaternion(rng);
      const along = AutoMovieGeometryQuaternion.prepareSlerp(a, b);
      unit(AutoMovieGeometryQuaternion.multiply(a, b));
      unit(along(rng()));
      assert.ok(qclose(along(0), a, tolerance), `start ${index}`);
      assert.ok(qclose(along(1), b, tolerance), `end ${index}`);
      const normal = AutoMovieGeometryQuaternion.normalize(a);
      quaternionNear(AutoMovieGeometryQuaternion.normalize(normal), normal);
      quaternionNear(
        AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.multiply(a, b), c),
        AutoMovieGeometryQuaternion.multiply(a, AutoMovieGeometryQuaternion.multiply(b, c)),
      );
    }
  });

  test("reports a symmetric rotation angle and normalizes the inputs when required", () => {
    const quarter = axisTurn("z", 90);
    near(AutoMovieGeometryQuaternion.angle(identity, quarter), Math.PI / 2);
    near(AutoMovieGeometryQuaternion.angle(quarter, identity), Math.PI / 2);
    near(AutoMovieGeometryQuaternion.angleAfterNormalize(q(0, 0, 0, 2), quarter), Math.PI / 2);
  });
});

describe("prepared rotations", () => {
  test("snapshots a nonunit axis and recognizes a zero axis", () => {
    const axis = { x: 0, y: 0, z: 2 };
    const read = AutoMovieGeometryQuaternion.prepareAxisAngle(axis);
    axis.x = 2;
    axis.z = 0;
    quaternionNear(read(180), axisTurn("z", 180));
    quaternionNear(read(90), axisTurn("z", 90));
    assert.deepEqual(AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 0 })(90), identity);
  });

  test("chooses the shorter spherical arc and owns both endpoints and results", () => {
    const start = { ...identity };
    const end = q(0, 0, -Math.sqrt(3) / 2, -0.5);
    const read = AutoMovieGeometryQuaternion.prepareSlerp(start, end);
    start.x = 1;
    end.z = 0;
    const midpoint = read(0.5);
    quaternionNear(midpoint, axisTurn("z", 60));
    midpoint.z = 0;
    for (const share of [1.5, 0, 1, -0.5, 0.25, 0.5])
      quaternionNear(read(share), axisTurn("z", 120 * share));
    assert.notEqual(read(0.5), read(0.5));
    // The same end with a positive sign reads the same rotations.
    const positive = AutoMovieGeometryQuaternion.prepareSlerp(identity, axisTurn("z", 120));
    for (const share of [0.75, 0, 1, 0.25, -0.5, 1.5])
      quaternionNear(positive(share), axisTurn("z", 120 * share));
    quaternionNear(AutoMovieGeometryQuaternion.prepareSlerp(identity, axisTurn("y", 200))(0.5), axisTurn("y", -80));
  });

  test("normalizes a near-parallel chord rather than stretching the rotation", () => {
    const halfAngle = Math.PI / 360;
    const read = AutoMovieGeometryQuaternion.prepareSlerp(identity, axisTurn("z", 1));
    for (const share of [0.25, 0.75, 1.5, 0, 1]) {
      const z = share * Math.sin(halfAngle);
      const w = 1 - share + share * Math.cos(halfAngle);
      const length = Math.hypot(z, w);
      quaternionNear(read(share), q(0, 0, z / length, w / length));
    }
  });
});

describe("rotating vectors", () => {
  test("writes the same geometric vector into separate and aliased storage", () => {
    const quarter = q(0, 0, Math.SQRT1_2, Math.SQRT1_2);
    for (const row of [
      { rotation: quarter, input: { x: 1, y: 2, z: 3 }, expected: { x: -2, y: 1, z: 3 } },
      {
        rotation: q(0, 0, 1, 0),
        input: { x: 1e308, y: 0, z: Number.MIN_VALUE },
        expected: { x: -1e308, y: 0, z: Number.MIN_VALUE },
      },
    ]) {
      const actual = AutoMovieGeometryQuaternion.rotateVector(row.rotation, row.input);
      vectorNear(actual, row.expected);
      assert.equal(actual.z, row.expected.z);
      const separate = { x: 0, y: 0, z: 0 };
      const aliased = { ...row.input };
      const original = { ...row.input };
      assert.equal(AutoMovieGeometryQuaternion.rotateVectorInto(row.rotation, row.input, separate), separate);
      assert.equal(AutoMovieGeometryQuaternion.rotateVectorInto(row.rotation, aliased, aliased), aliased);
      assert.deepEqual(aliased, actual);
      assert.deepEqual(separate, actual);
      assert.deepEqual(row.input, original);
      near(AutoMovieGeometryQuaternion.rotateVectorY(row.rotation, row.input), row.expected.y);
    }
    const max = { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 };
    assert.equal(AutoMovieGeometryQuaternion.rotateVector(axisTurn("z", 45), max).y, Infinity);
    assert.equal(AutoMovieGeometryQuaternion.rotateVectorY(axisTurn("z", 45), max), Infinity);
  });

  test("preserves NaN observations for nonfinite input and recovers a finite half turn", () => {
    const turn = axisTurn("y", 30);
    for (const [rotation, input] of [
      [{ ...turn, x: NaN }, { x: 1, y: 2, z: 3 }],
      [turn, { x: Infinity, y: 0, z: 0 }],
    ] as const) {
      const output = AutoMovieGeometryQuaternion.rotateVector(rotation, input);
      assert.ok([output.x, output.y, output.z].every(Number.isNaN));
    }
    assert.equal(
      AutoMovieGeometryQuaternion.rotateVector(axisTurn("y", 180), { x: Number.MAX_VALUE, y: 0, z: 0 }).x,
      -Number.MAX_VALUE,
    );
  });

  test("honors quaternion laws across unrelated axes, scales, and degenerate inputs", () => {
    const id: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
    assert.notEqual(id, AutoMovieGeometryQuaternion.identity());
    assert.deepEqual(id, AutoMovieGeometryQuaternion.create(0, 0, 0, 1));
    assert.notEqual(AutoMovieGeometryQuaternion.copy(id), id);
    assert.equal(AutoMovieGeometryQuaternion.dot(id, id), 1);

    for (const axis of [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 2, y: -3, z: 6 },
    ] as const) {
      const turn = AutoMovieGeometryQuaternion.prepareAxisAngle(axis);
      const q90: IAutoMovieQuaternion = turn(90);
      const q180: IAutoMovieQuaternion = turn(180);
      near(AutoMovieGeometryQuaternion.angle(id, q90), Math.PI / 2);
      near(AutoMovieGeometryQuaternion.angle(id, q180), Math.PI);
      near(AutoMovieGeometryQuaternion.angleAfterNormalize(q(q90.x * 5, q90.y * 5, q90.z * 5, q90.w * 5), id), Math.PI / 2);
      for (const s of [1e-3, 1, 1e3]) {
        const v: IAutoMovieVector3 = { x: 2 * s, y: -1 * s, z: 3 * s };
        const rv: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(q90, v);
        const into: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
        AutoMovieGeometryQuaternion.rotateVectorInto(q90, v, into);
        assert.deepEqual(into, rv);
        assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVectorY(q90, v) - rv.y) <= 1e-11 * s);
        const back: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(q90), rv);
        assert.ok(Math.abs(back.x - v.x) <= 1e-10 * s);
        assert.ok(Math.abs(back.y - v.y) <= 1e-10 * s);
        assert.ok(Math.abs(back.z - v.z) <= 1e-10 * s);

        const worldAA: IAutoMovieVector3 = AutoMovieGeometryQuaternion.conjugateAxisAngle(q90, v);
        const boneAA: IAutoMovieVector3 = AutoMovieGeometryQuaternion.unconjugateAxisAngle(q90, worldAA);
        assert.ok(Math.abs(boneAA.x - v.x) <= 1e-10 * s);
        assert.ok(Math.abs(boneAA.y - v.y) <= 1e-10 * s);
        assert.ok(Math.abs(boneAA.z - v.z) <= 1e-10 * s);
      }

      // fromAxisAngleVector and averageRotationsChordal across axes.
      const len: number = Math.sqrt(axis.x * axis.x + axis.y * axis.y + axis.z * axis.z);
      const angleRad: number = Math.PI / 3;
      const fromVec: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.fromAxisAngleVector({
        x: (axis.x / len) * angleRad,
        y: (axis.y / len) * angleRad,
        z: (axis.z / len) * angleRad,
      });
      near(AutoMovieGeometryQuaternion.angle(fromVec, turn(60)), 0);
      const avg: IAutoMovieQuaternion | null = AutoMovieGeometryQuaternion.averageRotationsChordal([id, q90], [1, 1]);
      assert.ok(avg !== null);
      near(AutoMovieGeometryQuaternion.angle(avg!, turn(45)), 0);
    }

    // Degenerate/no-value contracts.
    assert.deepEqual(AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 0 })(45), id);
    assert.deepEqual(AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: 0, z: 0 }), id);
    assert.equal(AutoMovieGeometryQuaternion.averageRotationsChordal([], []), null);
    assert.equal(AutoMovieGeometryQuaternion.averageRotationsChordal([id, axisTurn("y", 180)], [1, 1]), null);
  });

  test("covers prepareArc, extreme axes, cancellation fallback, and prepared read counts", () => {
    // prepareArc: constant angular speed across ordinary, tiny, identical, and slightly non-unit endpoints.
    const start = { ...identity };
    const end = axisTurn("z", 90);
    const arc = AutoMovieGeometryQuaternion.prepareArc(start, end);
    start.x = 1;
    end.w = 0;
    quaternionNear(arc(0), identity);
    quaternionNear(arc(0.5), axisTurn("z", 45));
    quaternionNear(arc(1), axisTurn("z", 90));
    quaternionNear(arc(1.5), axisTurn("z", 135));
    quaternionNear(arc(-0.5), axisTurn("z", -45));
    quaternionNear(AutoMovieGeometryQuaternion.prepareArc(identity, q(0, 0, -Math.SQRT1_2, -Math.SQRT1_2))(0.5), axisTurn("z", 45));

    const tinyAngle = 1e-8;
    const tinyEnd = q(0, 0, Math.sin(tinyAngle / 2), Math.cos(tinyAngle / 2));
    const tinyArc = AutoMovieGeometryQuaternion.prepareArc(identity, tinyEnd);
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.angle(identity, tinyArc(0.5)) - tinyAngle / 2) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.angle(tinyArc(0.5), tinyEnd) - tinyAngle / 2) <= 1e-15);

    quaternionNear(AutoMovieGeometryQuaternion.prepareArc(identity, identity)(0.3), identity);
    const subnormalEnd = q(0, 0, Number.MIN_VALUE, 1);
    const subnormalMid = AutoMovieGeometryQuaternion.prepareArc(identity, subnormalEnd)(0.5);
    assert.ok(Number.isFinite(subnormalMid.x) && Number.isFinite(subnormalMid.w));
    const slightlyNonUnit = q(0, 0, 1 + 1e-15, 0);
    const clampedMid = AutoMovieGeometryQuaternion.prepareArc(identity, slightlyNonUnit)(0.5);
    assert.ok(Number.isFinite(clampedMid.z) && Number.isFinite(clampedMid.w));

    // prepareAxisAngle at extreme finite magnitudes and single-read preparation across 16 probes.
    for (const s of [Number.MIN_VALUE, 1e308])
      quaternionNear(AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: s })(90), axisTurn("z", 90));
    let axisReads = 0;
    const watchedAxis = {
      get x(): number { ++axisReads; return 0; },
      get y(): number { ++axisReads; return 1; },
      get z(): number { ++axisReads; return 0; },
    };
    const turn = AutoMovieGeometryQuaternion.prepareAxisAngle(watchedAxis);
    assert.equal(axisReads, 3);
    for (let i = 0; i < 16; ++i) turn(i * 15);
    assert.equal(axisReads, 3);

    let endpointReads = 0;
    const watchedQ = {
      get x(): number { ++endpointReads; return 0; },
      get y(): number { ++endpointReads; return 0; },
      get z(): number { ++endpointReads; return Math.SQRT1_2; },
      get w(): number { ++endpointReads; return Math.SQRT1_2; },
    };
    const slerp = AutoMovieGeometryQuaternion.prepareSlerp(identity, watchedQ);
    assert.equal(endpointReads, 4);
    for (let i = 0; i < 16; ++i) slerp(i / 15);
    assert.equal(endpointReads, 4);

    endpointReads = 0;
    const watchedArc = AutoMovieGeometryQuaternion.prepareArc(identity, watchedQ);
    assert.equal(endpointReads, 4);
    for (let i = 0; i < 16; ++i) watchedArc(i / 15);
    assert.equal(endpointReads, 4);

    // angle micro-radian and antipodal boundary; dot and conjugate/unconjugate edit-and-undo parity.
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.angle(identity, tinyEnd) - tinyAngle) <= 1e-15);
    near(AutoMovieGeometryQuaternion.angle(identity, axisTurn("y", 180)), Math.PI);
    const vec = { x: 1e308, y: 0, z: Number.MIN_VALUE };
    const halfZ = q(0, 0, 1, 0);
    const conj = AutoMovieGeometryQuaternion.conjugateAxisAngle(halfZ, vec);
    assert.deepEqual(conj, { x: -1e308, y: 0, z: Number.MIN_VALUE });
    assert.deepEqual(AutoMovieGeometryQuaternion.unconjugateAxisAngle(halfZ, conj), vec);
    const into = { x: 0, y: 0, z: 0 };
    AutoMovieGeometryQuaternion.rotateVectorInto(halfZ, vec, into);
    assert.deepEqual(into, conj);
    assert.equal(AutoMovieGeometryQuaternion.dot(identity, halfZ), 0);

    // averageRotationsChordal: exact-expansion cancellation path normalizes each active rotation only once.
    // The four Klein-group rotations I, Rx(180), Ry(180), Rz(180) sum to the zero 3x3 matrix,
    // leaving 32 * 2^-48 = 2^-43 < 256 * EPS * 4 (triggers exact expansion) and > 2 * EPS * 4.
    let chordReads = 0;
    const watchedTarget = {
      get x(): number { ++chordReads; return 0; },
      get y(): number { ++chordReads; return Math.SQRT1_2; },
      get z(): number { ++chordReads; return 0; },
      get w(): number { ++chordReads; return Math.SQRT1_2; },
    };
    assert.ok(AutoMovieGeometryQuaternion.averageRotationsChordal([watchedTarget], [1]) !== null);
    const singleNormalizeReads = chordReads;
    chordReads = 0;
    const bigWeight = 2 ** 48;
    const cancelled = AutoMovieGeometryQuaternion.averageRotationsChordal(
      [identity, q(1, 0, 0, 0), q(0, 1, 0, 0), q(0, 0, 1, 0), watchedTarget],
      [bigWeight, bigWeight, bigWeight, bigWeight, 32],
    );
    assert.ok(cancelled !== null);
    near(AutoMovieGeometryQuaternion.angle(cancelled!, axisTurn("y", 90)), 0);
    assert.equal(chordReads, singleNormalizeReads);
  });
});

function q(x: number, y: number, z: number, w: number): IAutoMovieQuaternion {
  return { x, y, z, w };
}

function axisTurn(axis: "y" | "z", degrees: number): IAutoMovieQuaternion {
  const half = degrees * Math.PI / 360;
  return q(0, axis === "y" ? Math.sin(half) : 0, axis === "z" ? Math.sin(half) : 0, Math.cos(half));
}

function quaternionNear(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
  vectorNear(actual, expected);
  near(actual.w, expected.w);
}

function vectorNear(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  near(actual.x, expected.x);
  near(actual.y, expected.y);
  near(actual.z, expected.z);
}

function unit(actual: IAutoMovieQuaternion): void {
  near(Math.hypot(actual.x, actual.y, actual.z, actual.w), 1);
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `Expected ${actual} within ${tolerance} of ${expected}.`);
}
