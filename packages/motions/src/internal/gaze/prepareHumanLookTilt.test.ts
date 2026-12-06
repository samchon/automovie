import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareAuthoredHumanPhaseSequence } from "../phase-clock/prepareAuthoredHumanPhaseSequence";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanLookTilt } from "./prepareHumanLookTilt";

describe("prepareHumanLookTilt", () => {
  test("splits cervical lateral roll across neck and head with opposite signs for right vs left and records range variations", async () => {
    const context = motionActionContext(await humanFixtureBody("m-average"), {});
    const phases = prepareAuthoredHumanPhaseSequence(context, {
      phases: [{ name: "hold", length: 1 }],
    });

    const rightTilt = prepareHumanLookTilt(context, {
      phases,
      start: "start",
      end: "end",
      rise: 0.2,
      fall: 0.2,
      toward: "right",
      roll: 15,
    });
    const leftTilt = prepareHumanLookTilt(context, {
      phases,
      start: "start",
      end: "end",
      rise: 0.2,
      fall: 0.2,
      toward: "left",
      roll: 15,
    });

    assert.deepEqual(rightTilt.variations, []);
    function totalRollAt(part: typeof rightTilt, t: number): number {
      return (part.tracks ?? []).reduce((sum, track) => {
        if (track.type !== "joint") return sum;
        return sum + prepareReadPreparedVector(track.angles)(t).y;
      }, 0);
    }
    assert.ok(Math.abs(totalRollAt(rightTilt, 0.5) - 15) <= 1e-9);
    assert.ok(Math.abs(totalRollAt(leftTilt, 0.5) - -15) <= 1e-9);

    const varied = prepareHumanLookTilt(context, {
      phases,
      start: "start",
      end: "end",
      rise: 0.2,
      fall: 0.2,
      toward: "right",
      roll: {
        key: "look.tilt",
        novice: 8,
        elite: 12,
        unit: "degrees",
        axis: "path",
        source: { type: "provisional", missing: "test tilt" },
      },
    });
    assert.equal(varied.variations?.length, 1);
  });
});
