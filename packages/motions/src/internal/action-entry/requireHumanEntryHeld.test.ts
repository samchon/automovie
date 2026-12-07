import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { requireHumanEntryHeld } from "./requireHumanEntryHeld";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("requireHumanEntryHeld", () => {
  test("selects the requested holding hand and prefers the right hand when both hold the prop", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const both = motionActionContext(
      body,
      {},
      { holds: { left: "staff", right: "staff" } },
    );
    assert.equal(
      requireHumanEntryHeld(both, { prop: "staff", axis: "prop" }),
      "right",
    );
    assert.equal(
      requireHumanEntryHeld(both, { prop: "staff", side: "left", axis: "prop" }),
      "left",
    );
    const leftOnly = motionActionContext(body, {}, { holds: { left: "cup" } });
    assert.equal(
      requireHumanEntryHeld(leftOnly, { prop: "cup", axis: "prop" }),
      "left",
    );
  });

  test("refuses an unheld prop or wrong hand and lists currently held props as alternatives", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {}, { holds: { left: "cup" } });
    assert.throws(
      () =>
        requireHumanEntryHeld(context, {
          prop: "cup",
          side: "right",
          axis: "prop",
        }),
      {
        name: "HumanRefusal",
        kind: "affordance",
        axis: "prop",
        value: "cup",
        feasible: { kind: "alternatives", values: ["cup"] },
      },
    );
    assert.throws(
      () => requireHumanEntryHeld(context, { prop: "book", axis: "item" }),
      {
        name: "HumanRefusal",
        kind: "affordance",
        axis: "item",
        value: "book",
        feasible: { kind: "alternatives", values: ["cup"] },
      },
    );
  });
});
