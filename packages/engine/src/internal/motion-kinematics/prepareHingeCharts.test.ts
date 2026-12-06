import type { IAutoMovieJointAxes } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareHingeCharts } from "./prepareHingeCharts";

const basis: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
function turn(a: number, b: number): number {
  return Math.abs((((a - b) % 360) + 540) % 360 - 180);
}

describe("prepareHingeCharts", () => {
  const charts = prepareHingeCharts("rightHand", basis, undefined);

  test("reads a one-axis turn on its own axis in the principal chart", () => {
    const [flexed] = charts(AutoMovieEngineQuaternion.prepareAxisAngle(basis.flexion)(30));
    assert.ok(nclose(flexed.flexion!, 30, 1e-9) && nclose(flexed.abduction!, 0, 1e-9) && nclose(flexed.twist!, 0, 1e-9));
    const [abducted] = charts(AutoMovieEngineQuaternion.prepareAxisAngle(basis.abduction)(-20));
    assert.ok(nclose(abducted.abduction!, -20, 1e-9) && nclose(abducted.flexion!, 0, 1e-9));
    const [twisted] = charts(AutoMovieEngineQuaternion.prepareAxisAngle(basis.twist)(45));
    assert.ok(nclose(twisted.twist!, 45, 1e-9) && nclose(twisted.flexion!, 0, 1e-9));
    assert.equal(flexed.bone, "rightHand");
  });

  test("reads the rest as the other Euler family: every angle half a turn away", () => {
    const [principal, alternate] = charts(AutoMovieEngineQuaternion.identity());
    for (const key of ["flexion", "abduction", "twist"] as const) {
      assert.ok(nclose(principal[key]!, 0, 1e-9));
      assert.ok(nclose(turn(alternate[key]!, principal[key]!), 180, 1e-9));
    }
    assert.equal(alternate.bone, "rightHand");
  });
});
