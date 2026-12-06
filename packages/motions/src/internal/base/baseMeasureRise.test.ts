import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { riseSeatOff } from "../floor-support/recovery/riseSeatOff";
import { motionManner } from "../phase-clock/motionManner";
import { RATIO } from "../seated-placement/seated/RATIO";
import { descent } from "../seated-placement/seated-trajectory/descent";
import { baseMeasureRise } from "./baseMeasureRise";

describe("baseMeasureRise", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});

  test("measures a standing body's rise as a full-height descent at its manner's tempo", () => {
    assert.equal(context.entry.base.kind, "standing");
    const measured = baseMeasureRise(context, {});
    assert.equal(measured.rise, descent(Math.min(1, RATIO[1])) * motionManner(context, undefined).tempo);
    assert.equal(measured.seatOff, riseSeatOff(1));
  });
});
