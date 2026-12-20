import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createPoseFrames } from "./createPoseFrames";
import type { IPoseCompositionTables } from "./IPoseCompositionTables";
import type { IPoseFrames } from "./IPoseFrames";
import { prepareComposePoseFrames } from "./prepareComposePoseFrames";

const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

const HALF: number = Math.SQRT1_2;

function tables(offset: number): IPoseCompositionTables {
  return {
    count: 2,
    names: ["hips", "spine"],
    parents: Int32Array.of(-1, 0),
    rests: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1),
    offsets: Float64Array.of(0, 0, 0, offset, 0, 0),
  };
}

function compose(offset: number): IPoseFrames {
  return prepareComposePoseFrames(tables(offset))(
    Float64Array.of(0, 0, HALF, HALF, 0, 0, 0, 1),
    { x: 0, y: 0, z: 0, w: 1 },
    { x: 0, y: 0, z: 0 },
  );
}

describe("prepareComposePoseFrames", () => {
  test("rotates a near offset by the direct formula", () => {
    const frames: IPoseFrames = compose(2);
    const ty: number = 2 * (HALF * 2);
    assert.deepEqual(
      [...frames.position.subarray(3)],
      [2 + (0 - HALF * ty), 0 + HALF * ty, 0],
    );
  });

  test("recovers an offset whose direct rotation overflows", () => {
    const offset: number = 1.7e308;
    const frames: IPoseFrames = compose(offset);
    const [x, y, z] = frames.position.subarray(3);
    assert.ok(Math.abs(x!) <= offset * 1e-15, `x ${x}`);
    assert.ok(Math.abs(y! - offset) <= offset * 1e-15, `y ${y}`);
    assert.equal(z, 0);
  });

  test("rotates an overflowing offset as the vector rotation does", () => {
    // A 90° turn about (1, 0, 1)/√2. The offset's scaled reach overflows, yet
    // every component of the direct formula stays finite and is kept.
    const parent: IAutoMovieQuaternion = {
      x: 0.5,
      y: 0,
      z: 0.5,
      w: Math.SQRT1_2,
    };
    const offset: IAutoMovieVector3 = { x: 1.7e308, y: 3, z: -2 };
    const frames: IPoseFrames = prepareComposePoseFrames({
      count: 2,
      names: ["hips", "spine"],
      parents: Int32Array.of(-1, 0),
      rests: Float64Array.of(parent.x, parent.y, parent.z, parent.w, 0, 0, 0, 1),
      offsets: Float64Array.of(0, 0, 0, offset.x, offset.y, offset.z),
    })(
      Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1),
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 0, y: 0, z: 0 },
    );
    const rotated: IAutoMovieVector3 = rotateVector(parent, offset);
    assert.deepStrictEqual(
      [...frames.position.subarray(3)],
      [0 + rotated.x, 0 + rotated.y, 0 + rotated.z],
    );
  });

  test("reuses prepared output, honors call-owned into precedence, leaves unselected rows intact and isolates far-offset cache entries", () => {
    const normalTables: IPoseCompositionTables = {
      count: 3,
      names: ["hips", "spine", "chest"],
      parents: Int32Array.of(-1, 0, 1),
      rests: Float64Array.of(
        0, 0, 0, 1,
        0, HALF, 0, HALF,
        HALF, 0, 0, HALF,
      ),
      offsets: Float64Array.of(0, 0, 0, 0.2, 0.5, -0.1, -0.3, 0.4, 0.25),
    };
    const preparedOutput: IPoseFrames = createPoseFrames(3);
    preparedOutput.position.fill(42);
    preparedOutput.rotation.fill(42);
    preparedOutput.local.fill(42);

    const composeSubset = prepareComposePoseFrames(normalTables, [0, 1], preparedOutput);
    const articulations: Float64Array = Float64Array.of(
      0, 0, HALF, HALF,
      0, -0, 0, 1,
      0, 0, 0, 1,
    );
    const rootRot: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const rootPos: IAutoMovieVector3 = { x: 1, y: -2, z: 3 };

    const first: IPoseFrames = composeSubset(articulations, rootRot, rootPos);
    assert.equal(first, preparedOutput);
    // Unselected row 2 retains its sentinel values.
    assert.deepEqual([...first.position.subarray(6, 9)], [42, 42, 42]);
    assert.deepEqual([...first.rotation.subarray(8, 12)], [42, 42, 42, 42]);

    // Call-owned `into` takes precedence without overwriting `preparedOutput`.
    const snapshotPos: Float64Array = first.position.slice();
    const callOwned: IPoseFrames = createPoseFrames(3);
    callOwned.position.fill(-7);
    const second: IPoseFrames = composeSubset(
      articulations,
      { x: 0, y: HALF, z: 0, w: HALF },
      { x: 10, y: 20, z: 30 },
      callOwned,
    );
    assert.equal(second, callOwned);
    assert.deepEqual([...second.position.subarray(6, 9)], [-7, -7, -7]);
    assert.deepEqual([...preparedOutput.position], [...snapshotPos]);

    // Bit-exact parity against direct multiply + rotateVector on row 1.
    const expectedLocal0 = multiply({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: HALF, w: HALF });
    const expectedWorld0 = multiply(rootRot, expectedLocal0);
    const expectedLocal1 = multiply({ x: 0, y: HALF, z: 0, w: HALF }, { x: 0, y: -0, z: 0, w: 1 });
    const expectedWorld1 = multiply(expectedWorld0, expectedLocal1);
    const expectedRotOffset1 = rotateVector(expectedWorld0, { x: 0.2, y: 0.5, z: -0.1 });
    assert.ok(Object.is(first.rotation[4], expectedWorld1.x));
    assert.ok(Object.is(first.rotation[5], expectedWorld1.y));
    assert.ok(Object.is(first.rotation[6], expectedWorld1.z));
    assert.ok(Object.is(first.rotation[7], expectedWorld1.w));
    assert.ok(Object.is(first.position[3], rootPos.x + expectedRotOffset1.x));
    assert.ok(Object.is(first.position[4], rootPos.y + expectedRotOffset1.y));
    assert.ok(Object.is(first.position[5], rootPos.z + expectedRotOffset1.z));

    // Distinct offset Float64Array with huge values is not poisoned by normalTables's null cache entry.
    const hugeFrames: IPoseFrames = compose(1.7e308);
    assert.ok(Math.abs(hugeFrames.position[4]! - 1.7e308) <= 1.7e308 * 1e-15);
  });
});
