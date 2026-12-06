import { AutoMovieEngineGeometry } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildTennisNet } from "./buildTennisNet";

describe("Tennis net mesh", (): void => {
  test("leaves a twine cell open and blocks a ray on its cord from either side", (): void => {
    const net = buildTennisNet(0.45, 0.9, 1.1, 0.008, 0.05);
    const twine = AutoMovieEngineGeometry.createMeshRayCaster(net.twine);
    // The 0.45 m half span is ten cells. These rays cross the middle and edge of one cell.
    for (const z of [-1, 1]) {
      assert.equal(twine.blocked([0.0675, 0.014, z], [0, 0, -z], 2), false);
      assert.equal(twine.blocked([0.09, 0.014, z], [0, 0, -z], 2), true);
    }
  });

  test("emits the sagging top tape and the central strap as solid bands", (): void => {
    const net = buildTennisNet(0.45, 0.9, 1.1, 0.008, 0.05);
    const tape = AutoMovieEngineGeometry.createMeshRayCaster(net.tape);
    for (const z of [-1, 1])
      for (const [x, y, blocked] of [[0.1, 1.03, false], [0.36, 1.03, true], [0, 0.26, true]] satisfies [number, number, boolean][])
        assert.equal(tape.blocked([x, y, z], [0, 0, -z], 2), blocked);
  });
});
