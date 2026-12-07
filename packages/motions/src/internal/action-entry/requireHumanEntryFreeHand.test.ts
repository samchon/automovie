import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { requireHumanEntryFreeHand } from "./requireHumanEntryFreeHand";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("requireHumanEntryFreeHand", () => {
  test("returns the side when the hand neither holds a prop nor bears on a support", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(
      body,
      {},
      {
        holds: { right: "cup" },
        supports: [
          {
            part: "rightHand",
            kind: "plant",
            support: { kind: "ground" },
          },
        ],
      },
    );
    assert.equal(
      requireHumanEntryFreeHand(context, { side: "left", axis: "hand" }),
      "left",
    );
  });

  test("refuses a hand holding a prop, naming the prop as the refused value", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {}, { holds: { left: "lamp" } });
    assert.throws(
      () => requireHumanEntryFreeHand(context, { side: "left", axis: "hand" }),
      {
        name: "HumanRefusal",
        kind: "affordance",
        axis: "hand",
        value: "lamp",
      },
    );
  });

  test("refuses a hand bearing on a support, naming the hand part", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(
      body,
      {},
      {
        supports: [
          {
            part: "rightHand",
            kind: "plant",
            support: { kind: "ground" },
          },
        ],
      },
    );
    assert.throws(
      () => requireHumanEntryFreeHand(context, { side: "right", axis: "reach" }),
      {
        name: "HumanRefusal",
        kind: "affordance",
        axis: "reach",
        value: "rightHand",
      },
    );
  });
});
