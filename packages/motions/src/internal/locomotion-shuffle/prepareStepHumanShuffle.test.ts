import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import type { IHumanShuffle } from "./IHumanShuffle";
import { prepareStepHumanShuffle } from "./prepareStepHumanShuffle";

describe("prepareStepHumanShuffle", () => {
  test("advances both feet without mirroring until the final step of a lead-swapping shuffle", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const left0 = { ...ctx.entry.feet.left, ankle: { x: 0.1, y: 0.08, z: 0.12 } };
    const right0 = { ...ctx.entry.feet.right, ankle: { x: -0.1, y: 0.08, z: -0.12 } };

    const shuffle: IHumanShuffle = {
      entry: { left: left0, right: right0 },
      yaw: 0,
      count: 2,
      travel: { x: 0, y: 0, z: 0.2 },
      turn: 0,
      swap: true,
      bearing: false,
      first: "left",
      drag: false,
      clearance: 0.03,
      lift: 0,
      land: 0.3,
      span: 0.5,
      end: 1.2,
    };

    const step = prepareStepHumanShuffle(body, shuffle);
    const after0 = step({ left: left0, right: right0 }, 0);
    // Step 0 keeps left ahead of right: left.z = 0.32, right.z = 0.08
    assert.ok(nclose(after0.left.ankle.z, 0.32, 1e-9));
    assert.ok(nclose(after0.right.ankle.z, 0.08, 1e-9));

    const after1 = step(after0, 1);
    // Final step (index 1 === count - 1) swaps lead: right is now ahead of left!
    assert.ok(after1.right.ankle.z > after1.left.ankle.z + 0.2);
  });
});
