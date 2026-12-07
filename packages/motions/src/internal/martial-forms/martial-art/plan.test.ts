import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { plan } from "./plan";

describe("martial-art plan", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("sinks the horse stance by a fifth of thigh length over the hold window and returns cleanly", () => {
    const context = motionActionContext(body, { kind: "horseStance" as const, hold: 1.0 });
    const horse = plan(context);
    // prepare=0.6, hold=1.0, retract=0.6 -> 2.2 s.
    assert.ok(nclose(horse.end, 2.2, 1e-9));
    const mid = horse.posture(1.1);
    assert.ok(
      nclose(
        context.entry.posture.root.y - mid.root.y,
        0.2 * body.measure.thigh,
        1e-9,
      ),
    );
    assert.ok(nclose(horse.posture(0).root.y, context.entry.posture.root.y, 1e-12));
    assert.ok(nclose(horse.posture(2.2).root.y, context.entry.posture.root.y, 1e-12));
  });

  test("stages chokuZuki punch cycles and refuses non-integer counts or negative holds", () => {
    const zuki = plan(motionActionContext(body, { kind: "chokuZuki" as const, count: 2 }));
    // prepare=0.6 + (2*2 + 1)*0.2 + retract=0.6 = 2.2 s.
    assert.ok(nclose(zuki.end, 2.2, 1e-9));

    assert.throws(
      () => plan(motionActionContext(body, { kind: "chokuZuki" as const, count: 0.4 })),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "count",
    );
    assert.throws(
      () => plan(motionActionContext(body, { kind: "horseStance" as const, hold: -0.2 })),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "hold",
    );
  });
});
