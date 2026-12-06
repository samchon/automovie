import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compose } from "./compose";
import { identity } from "./identity";
import { multiply } from "./multiply";
import { transformPoint } from "./transformPoint";

const TURN: number[] = compose(
  { x: 1, y: -2, z: 0.5 },
  { x: 0, y: 0, z: 1, w: 0 },
  { x: 2, y: 1, z: 1 },
);
const SHIFT: number[] = compose(
  { x: 0, y: 3, z: -1 },
  { x: 1, y: 0, z: 0, w: 0 },
  { x: 1, y: 1, z: 2 },
);

describe("multiply", () => {
  test("applies the right matrix first", () => {
    const point = { x: 0.5, y: 2, z: -1 };
    assert.deepStrictEqual(
      transformPoint(multiply(TURN, SHIFT), point),
      transformPoint(TURN, transformPoint(SHIFT, point)),
    );
  });

  test("keeps a matrix under the identity on either side", () => {
    assert.deepStrictEqual(multiply(identity(), TURN), TURN);
    assert.deepStrictEqual(multiply(TURN, identity()), TURN);
  });
});
