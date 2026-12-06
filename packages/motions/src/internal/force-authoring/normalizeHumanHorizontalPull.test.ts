import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { normalizeHumanHorizontalPull } from "./normalizeHumanHorizontalPull";

describe("normalizeHumanHorizontalPull", () => {
  test("drops the vertical part and scales the floor part to unit length", () => {
    const pull: IAutoMovieVector3 = normalizeHumanHorizontalPull({ x: 3, y: 9, z: -4 });
    assert.equal(pull.y, 0);
    assert.ok(nclose(pull.x, 0.6) && nclose(pull.z, -0.8), `${pull.x}, ${pull.z}`);
  });

  test("keeps a unit floor direction and its heading for any length", () => {
    for (const scale of [1e-3, 1, 250]) {
      const pull: IAutoMovieVector3 = normalizeHumanHorizontalPull({ x: scale, y: 0, z: scale });
      assert.ok(nclose(Math.hypot(pull.x, pull.z), 1));
      assert.ok(nclose(pull.x, pull.z));
    }
  });

  test("refuses a direction with no horizontal part", () => {
    for (const direction of [{ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }])
      assert.throws(
        () => normalizeHumanHorizontalPull(direction),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === "direction",
      );
  });
});
