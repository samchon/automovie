import type { IAutoMoviePropBox } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { addToBox } from "./addToBox";
import { emptyBox } from "./emptyBox";

describe("addToBox", () => {
  test("makes an empty box hold exactly its first point", () => {
    const box: IAutoMoviePropBox = emptyBox();
    addToBox(box, { x: 1, y: 2, z: 3 });
    assert.deepEqual(box, { min: { x: 1, y: 2, z: 3 }, max: { x: 1, y: 2, z: 3 } });
  });

  test("grows each axis only where the point lies outside", () => {
    const box: IAutoMoviePropBox = {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 1, y: 1, z: 1 },
    };
    addToBox(box, { x: -1, y: 0.5, z: 2 });
    assert.deepEqual(box, { min: { x: -1, y: 0, z: 0 }, max: { x: 1, y: 1, z: 2 } });
  });
});
