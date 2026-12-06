import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareReadPreparedLimbFrame } from "../prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareHumanLegTrack } from "../prepared-tracks/prepareHumanLegTrack";
import { placeRangedShuffleLeg } from "./placeRangedShuffleLeg";

describe("placeRangedShuffleLeg", () => {
  test("re-closes a leg track's swivel and twist against the shuffle root while preserving its ankle frame curve", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const foot = ctx.entry.feet.left;
    const endAnkle = { x: foot.ankle.x + 0.18, y: foot.ankle.y, z: foot.ankle.z };

    const nominal = prepareHumanLegTrack(ctx, {
      side: "left",
      start: 0,
      end: 0.6,
      keys: [
        { type: "stop", time: 0, ankle: foot.ankle, rotation: foot.rotation },
        { type: "stop", time: 0.6, ankle: endAnkle, rotation: foot.rotation },
      ],
    });
    const root = {
      type: "root" as const,
      start: 0,
      end: 0.6,
      position: {
        times: [0, 0.6],
        width: 3,
        degree: 1,
        coefficients: [0, 0.15, ctx.entry.posture.root.y, 0, 0, 0],
      },
      rotation: {
        times: [0, 0.6],
        width: 4,
        degree: 0,
        coefficients: [0, 0, 0],
        origins: [0, 0, 0, 1],
      },
    };

    const placed = placeRangedShuffleLeg(ctx, root, nominal);
    assert.equal(placed.limb, "leftLeg");
    const read = prepareReadPreparedLimbFrame(placed);
    assert.ok(vclose(read(0).position, foot.ankle, 1e-9));
    assert.ok(vclose(read(0.6).position, endAnkle, 1e-9));
  });
});
