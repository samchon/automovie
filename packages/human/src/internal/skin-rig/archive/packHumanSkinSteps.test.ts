import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { packHumanSkinSteps } from "./packHumanSkinSteps";
import { skinShapeSteps } from "./skinShapeSteps";
import { unpackHumanSkinSteps } from "./unpackHumanSkinSteps";

describe("packHumanSkinSteps", (): void => {
  test("restores positions and normals bit for bit in fewer bytes", (): void => {
    for (const key of ["positions", "normals"] as const) {
      const steps: number = skinShapeSteps(key);
      const field: Float32Array = Float32Array.from(
        { length: 3 * 4096 },
        (_: unknown, i: number): number => {
          const whole: number = Math.round(9000 * Math.sin(i / 131));
          return whole === 0 ? 0 : whole / steps;
        },
      );
      const bytes: Uint8Array | null = packHumanSkinSteps(field, steps);
      assert.ok(bytes !== null && bytes.length < 2 * field.length);
      const back: Float32Array = unpackHumanSkinSteps(bytes, field.length, steps, field.length);
      assert.deepEqual(new Uint32Array(back.buffer), new Uint32Array(field.buffer));
    }
  });

  test("restores the ends of the range and jumps between them", (): void => {
    const field: Float32Array = new Float32Array(3 * 1024);
    field.set([-8, 8 - 2 ** -20, -8, 8 - 2 ** -20, -8, 0, -(2 ** -20), 2 ** -20, 8 - 2 ** -20]);
    const bytes: Uint8Array | null = packHumanSkinSteps(field, 2 ** 20);
    assert.ok(bytes !== null);
    assert.deepEqual(unpackHumanSkinSteps(bytes, field.length, 2 ** 20, field.length), field);
  });

  test("keeps one difference per axis of a rigid shape", (): void => {
    const field: Float32Array = Float32Array.from(
      { length: 3 * 18_218 },
      (_: unknown, i: number): number => [0.0075, -0.002, 0.001].map((v) => Math.round(v * 2 ** 20) / 2 ** 20)[i % 3]!,
    );
    const bytes: Uint8Array | null = packHumanSkinSteps(field, 2 ** 20);
    assert.ok(bytes !== null && bytes.length < 1024, `${bytes?.length}`);
    assert.deepEqual(unpackHumanSkinSteps(bytes, field.length, 2 ** 20, field.length), field);
  });

  test("leaves values between steps, beyond the range and negative zeros to another encoding", (): void => {
    for (const value of [2 ** -21, 8, -8.5, -0, Number.NaN]) {
      const field: Float32Array = new Float32Array(3 * 1024);
      field[2000] = value;
      assert.equal(packHumanSkinSteps(field, 2 ** 20), null, `${value}`);
    }
    assert.equal(packHumanSkinSteps(new Float32Array(3), 2 ** 20), null);
  });

  test("refuses a wrong count, a short stream and an expansion beyond the allowance", (): void => {
    const count: number = 3 * 4096;
    const bytes: Uint8Array = packHumanSkinSteps(new Float32Array(count), 2 ** 20)!;
    for (const wrong of [-3, 0, Number.NaN, Infinity, count - 3, count + 3, 2 ** 40, "12288"])
      assert.throws((): Float32Array => unpackHumanSkinSteps(bytes, wrong, 2 ** 20, 2 * count));
    assert.throws((): Float32Array => unpackHumanSkinSteps(bytes, count, 2 ** 20, count - 1), /bounds/u);
    assert.throws((): Float32Array => unpackHumanSkinSteps(bytes.slice(0, bytes.length / 2), count, 2 ** 20, count));
  });
});
