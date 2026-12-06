import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareReadPreparedLimbFrame } from "../prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareHumanLegTrack } from "../prepared-tracks/prepareHumanLegTrack";
import { prepareRangedShuffleFoot } from "./prepareRangedShuffleFoot";

describe("prepareRangedShuffleFoot", () => {
  test("returns the nominal track unchanged when no swing window alters the ankle and preserves planted endpoints", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const foot = ctx.entry.feet.left;
    const nominal = prepareHumanLegTrack(ctx, {
      side: "left",
      start: 0,
      end: 0.8,
      keys: [
        { type: "stop", time: 0, ankle: foot.ankle, rotation: foot.rotation },
        { type: "stop", time: 0.8, ankle: foot.ankle, rotation: foot.rotation },
      ],
    });
    const root = {
      type: "root" as const,
      start: 0,
      end: 0.8,
      position: {
        times: [0, 0.8],
        width: 3,
        degree: 0,
        coefficients: [
          ctx.entry.posture.root.x,
          ctx.entry.posture.root.y,
          ctx.entry.posture.root.z,
        ],
      },
      rotation: {
        times: [0, 0.8],
        width: 4,
        degree: 0,
        coefficients: [0, 0, 0],
        origins: [0, 0, 0, 1],
      },
    };

    assert.equal(prepareRangedShuffleFoot(ctx, "left", root, nominal, []), nominal);

    const swungNominal = prepareHumanLegTrack(ctx, {
      side: "left",
      start: 0,
      end: 0.8,
      keys: [
        { type: "stop", time: 0, ankle: foot.ankle, rotation: foot.rotation },
        {
          type: "pass",
          time: 0.4,
          ankle: { x: foot.ankle.x, y: foot.ankle.y + 0.12, z: foot.ankle.z - 0.35 },
          rotation: foot.rotation,
        },
        { type: "stop", time: 0.8, ankle: foot.ankle, rotation: foot.rotation },
      ],
    });
    const ranged = prepareRangedShuffleFoot(ctx, "left", root, swungNominal, [
      { start: 0.1, end: 0.7 },
    ]);
    const read = prepareReadPreparedLimbFrame(ranged);
    assert.ok(vclose(read(0).position, foot.ankle, 1e-9));
    assert.ok(vclose(read(0.8).position, foot.ankle, 1e-9));
  });
});
