import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanBalanceMargin } from "./prepareHumanBalanceMargin";
import { prepareHumanBalanceOffset } from "./prepareHumanBalanceOffset";
import { prepareHumanBalanceReading } from "./prepareHumanBalanceReading";

describe("prepareHumanBalanceReading", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;

  test("reads a quiet stance as balanced, flat-footed and needing no support move", (): void => {
    const reading = prepareHumanBalanceReading(body, undefined, undefined, true)(standing);
    assert.ok(reading.margin > 0);
    assert.equal(reading.flat, true);
    assert.equal("candidate" in reading, false);
  });

  test("agrees with the margin and the offset read alone", (): void => {
    const read = prepareHumanBalanceReading(body);
    for (const posture of [standing, { ...standing, yaw: standing.yaw + 50 }]) {
      const reading = read(posture);
      assert.ok(Math.abs(reading.margin - prepareHumanBalanceMargin(body)(posture)) < 1e-12);
      assert.ok(Math.abs(reading.offset - prepareHumanBalanceOffset(body)(posture)) < 1e-12);
    }
  });

  test("proposes a support move only when asked and the centre leaves the base", (): void => {
    const leaning: IAutoMovieMotionHumanPosture = {
      ...standing,
      root: AutoMovieEngineVector3.add(standing.root, { x: 0, y: 0, z: 0.35 }),
    };
    const unasked = prepareHumanBalanceReading(body)(leaning);
    assert.ok(unasked.margin < 0);
    assert.equal("candidate" in unasked, false);
    const asked = prepareHumanBalanceReading(body, undefined, undefined, true)(leaning);
    assert.ok(asked.candidate !== undefined && asked.candidate > 0 && asked.candidate <= 0.35);
    assert.ok(asked.candidate >= -unasked.margin - 1e-9);
    const recovered = prepareHumanBalanceReading(body)({
      ...leaning,
      root: AutoMovieEngineVector3.add(leaning.root, { x: 0, y: 0, z: -asked.candidate }),
    });
    assert.ok(recovered.margin > unasked.margin);
    // Moving root alone leaves the planted legs behind, recovering most of the rigid COM offset.
    assert.ok(Math.abs(recovered.margin) < 0.04, `expected boundary recovery, got ${recovered.margin}`);
  });
});
