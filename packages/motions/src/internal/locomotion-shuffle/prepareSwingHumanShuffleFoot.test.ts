import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import type { IHumanShuffle } from "./IHumanShuffle";
import { prepareStepHumanShuffle } from "./prepareStepHumanShuffle";
import { prepareSwingHumanShuffleFoot } from "./prepareSwingHumanShuffleFoot";

describe("prepareSwingHumanShuffleFoot", () => {
  test("lifts stepping feet, slides dragged trailing feet flat on the floor, and pins pivot ball sockets", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const base: IHumanShuffle = {
      entry: { left: ctx.entry.feet.left, right: ctx.entry.feet.right },
      yaw: 0,
      count: 1,
      travel: { x: 0.25, y: 0, z: 0 },
      turn: 0,
      swap: false,
      bearing: false,
      first: "left",
      drag: true,
      clearance: 0.04,
      lift: 0,
      land: 0.3,
      span: 0.5,
      end: 0.8,
    };

    const step = prepareStepHumanShuffle(body, base);
    const feet = [base.entry, step(base.entry, 0)];

    const leadSwing = prepareSwingHumanShuffleFoot(body, base, feet, "left")(0);
    const dragSwing = prepareSwingHumanShuffleFoot(body, base, feet, "right")(0);
    assert.ok(leadSwing(0.5).ankle.y > base.entry.left.ankle.y + 0.02);
    assert.ok(nclose(dragSwing(0.5).ankle.y, base.entry.right.ankle.y, 1e-12));

    const pivotShuffle: IHumanShuffle = {
      ...base,
      travel: { x: 0, y: 0, z: 0 },
      turn: 60,
      pivot: "left",
      drag: false,
    };
    const pivotFeet = [
      pivotShuffle.entry,
      prepareStepHumanShuffle(body, pivotShuffle)(pivotShuffle.entry, 0),
    ];
    const pivotSwing = prepareSwingHumanShuffleFoot(body, pivotShuffle, pivotFeet, "left")(0);
    const ballOf = prepareHumanFootPoint(body, "left", "ball")();
    assert.ok(vclose(ballOf(pivotSwing(0)), ballOf(pivotSwing(0.5)), 1e-9));
  });
});
