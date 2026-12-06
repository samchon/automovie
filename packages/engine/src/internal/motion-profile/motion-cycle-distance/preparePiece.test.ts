import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePiece } from "./preparePiece";

describe("preparePiece", () => {
  const piece = preparePiece([
    { speed: 1, length: 1 },
    { speed: 3, length: 2 },
    { speed: 5, length: 2 },
  ]);

  test("holds the first row's length below the table and the last row's above it", () => {
    assert.deepEqual(piece(0.5), { base: 1, slope: 0 });
    assert.deepEqual(piece(1), { base: 1, slope: 0 });
    assert.deepEqual(piece(7), { base: 2, slope: 0 });
  });

  test("interpolates linearly between rows: L = 1/2 + v/2 between 1 and 3 m/s", () => {
    assert.deepEqual(piece(2), { base: 0.5, slope: 0.5 });
  });

  test("takes the piece above on a row, which agrees there with the piece below", () => {
    const above = piece(3);
    assert.deepEqual(above, { base: 2, slope: 0 });
    assert.equal(0.5 + 0.5 * 3, above.base + above.slope * 3);
  });

  test("returns one constant piece for a single row", () => {
    assert.deepEqual(preparePiece([{ speed: 2, length: 1.2 }])(9), { base: 1.2, slope: 0 });
  });
});
