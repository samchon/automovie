import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanInteractionMeshSideValue } from "./prepareHumanInteractionMeshSideValue";

/** A unit corner tetrahedron: the origin and the three axis points, in that order. */
const UNIT: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1);

describe("prepareHumanInteractionMeshSideValue", () => {
  test("gives the right-handed determinant over the reference area", () => {
    assert.ok(nclose(prepareHumanInteractionMeshSideValue({ corners: [0, 1, 2, 3], area: 1, activation: 0 })(UNIT), 1));
    assert.ok(nclose(prepareHumanInteractionMeshSideValue({ corners: [0, 1, 2, 3], area: 0.25, activation: 0 })(UNIT), 4));
  });

  test("changes sign when two corners swap, the side then lying on its other face", () => {
    assert.ok(nclose(prepareHumanInteractionMeshSideValue({ corners: [0, 2, 1, 3], area: 1, activation: 0 })(UNIT), -1));
  });

  test("gives zero for a flattened side and is unchanged by translating every point", () => {
    const flat: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0);
    assert.ok(nclose(prepareHumanInteractionMeshSideValue({ corners: [0, 1, 2, 3], area: 1, activation: 0 })(flat), 0));
    const moved: Float64Array = UNIT.map((v: number, i: number) => v + [5, -2, 0.5][i % 3]!);
    assert.ok(nclose(prepareHumanInteractionMeshSideValue({ corners: [0, 1, 2, 3], area: 1, activation: 0 })(moved), 1));
  });
});
