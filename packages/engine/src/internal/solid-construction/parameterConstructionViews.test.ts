import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { parameterConstructionViews } from "./parameterConstructionViews";

describe("parameterConstructionViews", () => {
  test("names a phase parameter", () => {
    assert.deepEqual(parameterConstructionViews({ type: "phase" }), { kind: "phase" });
  });

  test("leans an arc only along the station rail", () => {
    assert.deepEqual(parameterConstructionViews({ type: "arc", rail: "station" }), { kind: "arc", lean: true });
    assert.deepEqual(parameterConstructionViews({ type: "arc", rail: "square" }), { kind: "arc" });
    assert.deepEqual(parameterConstructionViews({ type: "arc" }), { kind: "arc" });
  });

  test("scales an angle's centre to millimetres and keeps its directions", () => {
    assert.deepEqual(
      parameterConstructionViews({
        type: "angle",
        centre: { x: 0.1, y: 0, z: -0.02 },
        normal: { x: 0, y: 0, z: 1 },
        reference: { x: 1, y: 0, z: 0 },
      }),
      { kind: "angle", centre: [100, 0, -20], normal: [0, 0, 1], reference: [1, 0, 0] },
    );
  });
});
