import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type { IAutoMovieAngleRange } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitVariablesBounds } from "./prepareHumanFitVariablesBounds";

describe("prepareHumanFitVariablesBounds", () => {
  test("bounds a place and a heading by the trust radius alone, in their units", () => {
    // A place moves at most 0.08 m per unit radius, counted in centimetres; a
    // heading 12° per unit radius, counted in degrees.
    const rows = prepareHumanFitVariablesBounds([
      { kind: "place", axis: "x" },
      { kind: "heading", axis: "yaw" },
    ])(Float64Array.from([3, -170]), 0.5);
    assert.deepEqual(
      rows.map(({ key, index, coef }) => ({ key, index, coef })),
      [
        { key: "bound:0", index: [0], coef: [1] },
        { key: "bound:1", index: [1], coef: [1] },
      ],
    );
    assert.ok(Math.abs(rows[0]!.l + 4) < 1e-12 && Math.abs(rows[0]!.u - 4) < 1e-12);
    assert.deepEqual([rows[1]!.l, rows[1]!.u], [-6, 6]);
  });

  test("clips an angle's step at the joint's range of motion", () => {
    const flexion: IAutoMovieAngleRange = AutoMovieEngineDefaultHumanoidRom.leftLowerLeg!.flexion!;
    const bounds = prepareHumanFitVariablesBounds([
      { kind: "angle", bone: "leftLowerLeg", axis: 0 },
    ]);
    // At the range's top no step opens upward; the downward step is the radius'.
    const top = bounds(Float64Array.from([flexion.max]), 1)[0]!;
    assert.deepEqual([top.l, top.u], [Math.max(-12, flexion.min - flexion.max), 0]);
    // One degree under the top opens one degree upward.
    const under = bounds(Float64Array.from([flexion.max - 1]), 1)[0]!;
    assert.equal(under.u, 1);
  });

  test("collapses the box to nought when the angle lies further outside its range than one step", () => {
    const flexion: IAutoMovieAngleRange = AutoMovieEngineDefaultHumanoidRom.leftLowerLeg!.flexion!;
    const row = prepareHumanFitVariablesBounds([
      { kind: "angle", bone: "leftLowerLeg", axis: 0 },
    ])(Float64Array.from([flexion.max + 100]), 1)[0]!;
    assert.deepEqual([row.l, row.u], [0, 0]);
  });
});
