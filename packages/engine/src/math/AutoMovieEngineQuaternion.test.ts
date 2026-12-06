import { AutoMovieEngineQuaternion as Quaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { makeRng } from "../../../../tooling/test-runner/src/support/engine/makeRng";
import { randomUnitQuaternion } from "../../../../tooling/test-runner/src/support/engine/randomUnitQuaternion";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

const identity = q(0, 0, 0, 1);
const tolerance = 1e-12;

describe("quaternion algebra", () => {
  test("copies the four components and measures the half-turn cosine with a dot product", () => {
    const value = Quaternion.create(1, 2, 3, 4);
    assert.deepEqual(value, q(1, 2, 3, 4));
    const copy = Quaternion.copy(value);
    assert.notEqual(copy, value);
    assert.deepEqual(copy, value);
    near(Quaternion.dot(Quaternion.identity(), axisTurn("y", 60)), Math.sqrt(3) / 2);
  });

  test("multiplies directed axis products and composes rotations in order", () => {
    const i = q(1, 0, 0, 0);
    const j = q(0, 1, 0, 0);
    const k = q(0, 0, 1, 0);
    quaternionNear(Quaternion.multiply(i, j), k);
    quaternionNear(Quaternion.multiply(j, i), q(0, 0, -1, 0));
    quaternionNear(Quaternion.multiply(i, i), q(0, 0, 0, -1));
    const y90 = axisTurn("y", 90);
    quaternionNear(Quaternion.multiply(y90, identity), y90);
    quaternionNear(Quaternion.multiply(identity, y90), y90);
    quaternionNear(Quaternion.multiply(y90, y90), j);
    quaternionNear(Quaternion.multiply(Quaternion.multiply(i, j), k), q(0, 0, 0, -1));
    quaternionNear(Quaternion.multiply(i, Quaternion.multiply(j, k)), q(0, 0, 0, -1));
  });

  test("normalizes and inverts scaled quaternions including extreme finite values", () => {
    const length = Math.sqrt(30);
    quaternionNear(Quaternion.normalize(q(1, 2, 3, 4)), q(1 / length, 2 / length, 3 / length, 4 / length));
    quaternionNear(Quaternion.inverse(q(1, 2, 3, 4)), q(-1 / length, -2 / length, -3 / length, 4 / length));
    for (const scale of [Number.MIN_VALUE, 2 ** -600, 2 ** 600]) {
      quaternionNear(Quaternion.normalize(q(scale, scale, scale, scale)), q(0.5, 0.5, 0.5, 0.5));
      quaternionNear(Quaternion.inverse(q(scale, 0, 0, 0)), q(-1, 0, 0, 0));
      quaternionNear(Quaternion.normalize(q(scale, 0, 0, 0)), q(1, 0, 0, 0));
    }
    assert.deepEqual(Quaternion.normalize(q(0, 0, 0, 0)), identity);
    assert.deepEqual(Quaternion.inverse(q(0, 0, 0, 0)), identity);
  });

  test("keeps products and arcs unit, endpoints exact and products associative over seeded rotations", () => {
    // A fixed seed replays the same 256 triples of unit rotations.
    const rng = makeRng(0x51ed7a17);
    for (let index = 0; index < 256; ++index) {
      const a = randomUnitQuaternion(rng);
      const b = randomUnitQuaternion(rng);
      const c = randomUnitQuaternion(rng);
      const along = Quaternion.prepareSlerp(a, b);
      unit(Quaternion.multiply(a, b));
      unit(along(rng()));
      assert.ok(qclose(along(0), a, tolerance), `start ${index}`);
      assert.ok(qclose(along(1), b, tolerance), `end ${index}`);
      const normal = Quaternion.normalize(a);
      quaternionNear(Quaternion.normalize(normal), normal);
      quaternionNear(
        Quaternion.multiply(Quaternion.multiply(a, b), c),
        Quaternion.multiply(a, Quaternion.multiply(b, c)),
      );
    }
  });

  test("reports a symmetric rotation angle and normalizes the inputs when required", () => {
    const quarter = axisTurn("z", 90);
    near(Quaternion.angle(identity, quarter), Math.PI / 2);
    near(Quaternion.angle(quarter, identity), Math.PI / 2);
    near(Quaternion.angleAfterNormalize(q(0, 0, 0, 2), quarter), Math.PI / 2);
  });
});

describe("prepared rotations", () => {
  test("snapshots a nonunit axis and recognizes a zero axis", () => {
    const axis = { x: 0, y: 0, z: 2 };
    const read = Quaternion.prepareAxisAngle(axis);
    axis.x = 2;
    axis.z = 0;
    quaternionNear(read(180), axisTurn("z", 180));
    quaternionNear(read(90), axisTurn("z", 90));
    assert.deepEqual(Quaternion.prepareAxisAngle({ x: 0, y: 0, z: 0 })(90), identity);
  });

  test("chooses the shorter spherical arc and owns both endpoints and results", () => {
    const start = { ...identity };
    const end = q(0, 0, -Math.sqrt(3) / 2, -0.5);
    const read = Quaternion.prepareSlerp(start, end);
    start.x = 1;
    end.z = 0;
    const midpoint = read(0.5);
    quaternionNear(midpoint, axisTurn("z", 60));
    midpoint.z = 0;
    for (const share of [1.5, 0, 1, -0.5, 0.25, 0.5])
      quaternionNear(read(share), axisTurn("z", 120 * share));
    assert.notEqual(read(0.5), read(0.5));
    // The same end with a positive sign reads the same rotations.
    const positive = Quaternion.prepareSlerp(identity, axisTurn("z", 120));
    for (const share of [0.75, 0, 1, 0.25, -0.5, 1.5])
      quaternionNear(positive(share), axisTurn("z", 120 * share));
    quaternionNear(Quaternion.prepareSlerp(identity, axisTurn("y", 200))(0.5), axisTurn("y", -80));
  });

  test("normalizes a near-parallel chord rather than stretching the rotation", () => {
    const halfAngle = Math.PI / 360;
    const read = Quaternion.prepareSlerp(identity, axisTurn("z", 1));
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
      const actual = Quaternion.rotateVector(row.rotation, row.input);
      vectorNear(actual, row.expected);
      assert.equal(actual.z, row.expected.z);
      const separate = { x: 0, y: 0, z: 0 };
      const aliased = { ...row.input };
      const original = { ...row.input };
      assert.equal(Quaternion.rotateVectorInto(row.rotation, row.input, separate), separate);
      assert.equal(Quaternion.rotateVectorInto(row.rotation, aliased, aliased), aliased);
      assert.deepEqual(aliased, actual);
      assert.deepEqual(separate, actual);
      assert.deepEqual(row.input, original);
      near(Quaternion.rotateVectorY(row.rotation, row.input), row.expected.y);
    }
    const max = { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 };
    assert.equal(Quaternion.rotateVector(axisTurn("z", 45), max).y, Infinity);
    assert.equal(Quaternion.rotateVectorY(axisTurn("z", 45), max), Infinity);
  });

  test("preserves NaN observations for nonfinite input and recovers a finite half turn", () => {
    const turn = axisTurn("y", 30);
    for (const [rotation, input] of [
      [{ ...turn, x: NaN }, { x: 1, y: 2, z: 3 }],
      [turn, { x: Infinity, y: 0, z: 0 }],
    ] as const) {
      const output = Quaternion.rotateVector(rotation, input);
      assert.ok([output.x, output.y, output.z].every(Number.isNaN));
    }
    assert.equal(
      Quaternion.rotateVector(axisTurn("y", 180), { x: Number.MAX_VALUE, y: 0, z: 0 }).x,
      -Number.MAX_VALUE,
    );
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
