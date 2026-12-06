import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IPoseCompositionTables } from "./IPoseCompositionTables";
import type { IPoseFrames } from "./IPoseFrames";
import { prepareComposePoseFrames } from "./prepareComposePoseFrames";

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
});
