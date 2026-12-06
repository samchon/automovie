import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { template } from "./template";

describe("martial-art template", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("prepares a martialArt family action with smooth fromRelax cuts to stand and martialArt", () => {
    const prepared = template(
      motionActionContext(body, { kind: "horseStance" as const, hold: 0.8 }),
    );
    assert.equal(prepared.family, "martialArt");
    assert.ok(nclose(prepared.end, 2.0, 1e-9));
    assert.equal(prepared.contacts.length, 2);
    assert.ok("stand" in prepared.interrupts && "martialArt" in prepared.interrupts);

    assert.throws(
      () => template(motionActionContext(body, { kind: "chokuZuki" as const, count: 0 })),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "count",
    );
  });
});
