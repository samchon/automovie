import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareReadPreparedLimbFrame } from "../prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareHumanLegTrack } from "../prepared-tracks/prepareHumanLegTrack";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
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
    const root = prepareHumanRootTrack({
      start: 0,
      end: 0.6,
      position: [
        { type: "stop", time: 0, value: ctx.entry.posture.root },
        {
          type: "stop",
          time: 0.6,
          value: {
            x: ctx.entry.posture.root.x + 0.15,
            y: ctx.entry.posture.root.y,
            z: ctx.entry.posture.root.z,
          },
        },
      ],
      rotation: [
        { type: "stop", time: 0, value: { x: 0, y: 0, z: 0, w: 1 } },
        { type: "stop", time: 0.6, value: { x: 0, y: 0, z: 0, w: 1 } },
      ],
    });

    const placed = placeRangedShuffleLeg(ctx, root, nominal);
    assert.equal(placed.limb, "leftLeg");
    const read = prepareReadPreparedLimbFrame(placed);
    assert.ok(vclose(read(0).position, foot.ankle, 1e-9));
    assert.ok(vclose(read(0.6).position, endAnkle, 1e-9));
  });
});
