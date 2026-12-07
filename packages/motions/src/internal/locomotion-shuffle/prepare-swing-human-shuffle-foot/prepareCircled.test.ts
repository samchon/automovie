import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import type { IHumanShuffle } from "../IHumanShuffle";
import { prepareCircled } from "./prepareCircled";

describe("prepareCircled", () => {
  test("turns a foot about the stance centre by ratio * turn and translates by ratio * travel", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const from = { ankle: { x: 0, y: 0.08, z: 0.2 }, rotation: identity };
    const shuffle: IHumanShuffle = {
      entry: { left: from, right: from },
      yaw: 0,
      count: 1,
      travel: { x: 0.4, y: 0, z: 0 },
      turn: 90,
      swap: false,
      bearing: false,
      first: "left",
      drag: false,
      clearance: 0.03,
      lift: 0,
      land: 0.4,
      span: 0.4,
      end: 0.8,
    };

    const circled = prepareCircled(shuffle, from, { x: 0, y: 0, z: 0 });
    assert.ok(vclose(circled(0).ankle, { x: 0, y: 0.08, z: 0.2 }, 1e-12));
    // Turning (0, 0.08, 0.2) by +90 deg about +Y gives (0.2, 0.08, 0), plus travel (0.4, 0, 0) => (0.6, 0.08, 0).
    assert.ok(vclose(circled(1).ankle, { x: 0.6, y: 0.08, z: 0 }, 1e-12));
  });
});
