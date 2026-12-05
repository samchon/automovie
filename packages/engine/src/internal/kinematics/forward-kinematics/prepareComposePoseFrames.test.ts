import { assert, describe, test } from "../../../../../../test/src/support/unit";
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
});
