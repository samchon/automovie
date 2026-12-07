import type { IAutoMovieMotionHumanKnockdown, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { knockdown } from "./knockdown";

describe("knockdown", () => {
  test("collapses through seated/stroke to supine down/relax with physicalWindow ending at down and no outgoing cuts", async () => {
    const body = await humanFixtureBody("m-average");
    const prepared: IAutoMovieMotionHumanPrepared = knockdown(
      motionActionContext<IAutoMovieMotionHumanKnockdown.IParams>(body, { hold: 1.2 }),
    );

    assert.equal(prepared.physical, true);
    assert.equal(prepared.decisive, "seated");
    assert.deepEqual(prepared.interrupts, {});
    assert.ok(prepared.accepts?.any !== undefined);

    const seatedTime = prepared.events.find((e) => e.name === "seated")?.time;
    const strokeTime = prepared.events.find((e) => e.name === "stroke")?.time;
    const downTime = prepared.events.find((e) => e.name === "down")?.time;
    const relaxTime = prepared.events.find((e) => e.name === "relax")?.time;
    assert.ok(seatedTime !== undefined && downTime !== undefined);
    assert.equal(seatedTime, strokeTime);
    assert.equal(downTime, relaxTime);
    assert.ok(seatedTime > 0 && downTime > seatedTime);
    assert.ok(Math.abs(prepared.end - (downTime + 1.2)) <= 1e-9);
    assert.deepEqual(prepared.physicalWindow, { start: 0, end: downTime });
  });

  test("refuses negative hold durations on axis 'hold'", async () => {
    const body = await humanFixtureBody("m-average");
    assert.throws(
      () =>
        knockdown(
          motionActionContext<IAutoMovieMotionHumanKnockdown.IParams>(body, { hold: -0.25 }),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "hold",
    );
  });
});
