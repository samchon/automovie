import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { requireHumanEntryPartner } from "./requireHumanEntryPartner";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("requireHumanEntryPartner", () => {
  test("returns a named performer distinct from the acting subject", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {}, { subject: "alice" });
    assert.equal(
      requireHumanEntryPartner(context, { partner: "bob", axis: "partner" }),
      "bob",
    );
  });

  test("refuses an omitted partner and a self-reference as participant refusals", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {}, { subject: "alice" });
    assert.throws(
      () =>
        requireHumanEntryPartner(context, {
          partner: undefined,
          axis: "partner",
        }),
      {
        name: "HumanRefusal",
        kind: "participant",
        axis: "partner",
        value: null,
      },
    );
    assert.throws(
      () =>
        requireHumanEntryPartner(context, {
          partner: "alice",
          axis: "target",
        }),
      {
        name: "HumanRefusal",
        kind: "participant",
        axis: "target",
        value: "alice",
      },
    );
  });
});
