import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";
import { AutoMovieMotionHumanBase } from "@automovie/motions";

import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { assert, test } from "../../../../test/src/support/unit";

test("measures the time and footfalls from the stated stance regardless of entry", async () => {
  const body = await humanFixtureBody("m-average");
  const stance = motionActionContext(body, {}, {
    at: { x: 1.2, y: 0, z: 0 },
    yaw: 90,
  }).entry.posture;
  const halfTurn: number = (65 * Math.PI) / 180;
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { x: 2.67, y: 0, z: -0.3 },
      rotation: { x: 0, y: Math.sin(halfTurn), z: 0, w: Math.cos(halfTurn) },
    },
  };
  const reference: IAutoMovieMotionHumanBase.IRouted = AutoMovieMotionHumanBase.route(
    motionActionContext(body, {}, { posture: stance }),
    { target },
  );
  assert.ok(reference.duration > 0 && reference.steps > 0);
  assert.ok(reference.lastFootfall <= reference.duration);
  for (const entry of [{}, { at: { x: -3, y: 0, z: 1 }, yaw: 180 }]) {
    const context = motionActionContext(body, {}, entry);
    const routed: IAutoMovieMotionHumanBase.IRouted = AutoMovieMotionHumanBase.route(context, { target, stance });
    assert.ok(nclose(routed.duration, reference.duration, 1e-9));
    assert.equal(routed.steps, reference.steps);
    assert.ok(nclose(routed.lastFootfall, reference.lastFootfall, 1e-9));
  }
});
