import type { IAutoMovieLoftViewRead } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { create } from "../engineLoftSectionBoundary/create";
import { bounds } from "./bounds";

const inputs: IAutoMovieLoftViewRead.IJets = {
  extents: [[2, 0, 0], [2, 0, 0], [2, 0, 0], [2, 0, 0]],
  shoulders: [[0.4, 0, 0], [0.4, 0, 0], [0.4, 0, 0], [0.4, 0, 0]],
};

describe("bounds", () => {
  test("reads a native span's bounds from its bridge ends", () => {
    const law = create({ station: 3, inputs }, { station: 8, inputs });
    assert.ok(law.success);
    if (law.success) assert.deepEqual(bounds({ kind: "native", law: law.value }), [3, 8]);
  });

  test("reads a basis span's declared bounds", () => {
    assert.deepEqual(bounds({ kind: "basis", from: -2, to: 5 }), [-2, 5]);
  });
});
