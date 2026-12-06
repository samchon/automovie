import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { horizontalSpeed } from "./horizontalSpeed";

describe("horizontalSpeed", (): void => {
  test("the XZ displacement is divided by the elapsed seconds", (): void => {
    assert.equal(
      horizontalSpeed(
        { time: 1, position: { x: 0, y: 0, z: 0 } },
        { time: 1.5, position: { x: 3, y: 0, z: 4 } },
      ),
      10,
    );
  });

  test("a purely vertical move is not a slide", (): void => {
    assert.equal(
      horizontalSpeed(
        { time: 0, position: { x: 2, y: 0, z: -1 } },
        { time: 0.25, position: { x: 2, y: 5, z: -1 } },
      ),
      0,
    );
  });
});
