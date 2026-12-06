import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMatrix4 } from "../index";

describe("AutoMovieEngineMatrix4", (): void => {
  test("transformDrawingPoint applies a column-major 4 x 4 matrix to a point", (): void => {
    /** Rounding of one affine product. */
    const ROUNDING: number = 1e-12;

    const translation: number[] = [
      1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 2, 3, 1,
    ];
    assert.equal(
      vclose(
        AutoMovieEngineMatrix4.transformPoint(translation, {
          x: 0,
          y: 0,
          z: 0,
        }),
        { x: 1, y: 2, z: 3 },
        ROUNDING,
      ),
      true,
      "a translation",
    );
    const turn: number[] = [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 5, 1];
    assert.equal(
      vclose(
        AutoMovieEngineMatrix4.transformPoint(turn, {
          x: 1,
          y: 0,
          z: 0,
        }),
        { x: 0, y: 1, z: 5 },
        ROUNDING,
      ),
      true,
      "a quarter turn and a lift",
    );
  });

  test("column-major matrix algebra supplies identity, TRS composition and ordered matrix multiplication", (): void => {
    function close(a: number[], b: number[], eps: number = 1e-6): boolean {
      return (
        a.length === b.length &&
        a.every((v: number, i: number): boolean => nclose(v, b[i]!, eps))
      );
    }

    // identity
    assert.equal(
      close(
        AutoMovieEngineMatrix4.identity(),
        [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      ),
      true,
      "identity matrix",
    );

    // compose translation + scale, identity rotation
    const ts: number[] = AutoMovieEngineMatrix4.compose(
      { x: 1, y: 2, z: 3 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 2, y: 2, z: 2 },
    );
    assert.equal(
      close(ts, [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 1, 2, 3, 1]),
      true,
      "compose places scale on diagonal, translation in last column",
    );

    // compose a 90° rotation about +Y
    const s: number = Math.SQRT1_2;
    const rotY: number[] = AutoMovieEngineMatrix4.compose(
      { x: 0, y: 0, z: 0 },
      { x: 0, y: s, z: 0, w: s },
      { x: 1, y: 1, z: 1 },
    );
    assert.equal(
      close(rotY, [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]),
      true,
      "compose 90° about Y maps +X to −Z",
    );

    // identity is the multiplicative unit
    assert.equal(
      close(
        AutoMovieEngineMatrix4.multiply(AutoMovieEngineMatrix4.identity(), ts),
        ts,
      ),
      true,
      "identity · M = M",
    );

    // T · S product: translate after scale
    const t: number[] = AutoMovieEngineMatrix4.compose(
      { x: 5, y: 0, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 1, y: 1, z: 1 },
    );
    const scale: number[] = AutoMovieEngineMatrix4.compose(
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 3, y: 3, z: 3 },
    );
    assert.equal(
      close(
        AutoMovieEngineMatrix4.multiply(t, scale),
        [3, 0, 0, 0, 0, 3, 0, 0, 0, 0, 3, 0, 5, 0, 0, 1],
      ),
      true,
      "T · S scales the basis and keeps the translation",
    );
  });
});
