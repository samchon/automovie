import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readHumanObjectOverSurface } from "./readHumanObjectOverSurface";

const identity = { x: 0, y: 0, z: 0, w: 1 };

describe("readHumanObjectOverSurface", async () => {
  const body = await humanFixtureBody("m-average");
  const desk: IAutoMovieMotionHumanProp = {
    subject: "desk",
    fixed: true,
    frame: { position: { x: 1, y: 0.75, z: 2 }, rotation: identity },
    points: {},
    affordances: [
      {
        id: "top",
        kind: "surface",
        width: 1.0,
        depth: 0.6,
        frame: { translation: { x: 0, y: 0, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
        extent: null,
      },
    ],
  };
  const context = motionActionContext(body, {}, { props: [desk] });

  test("measures signed height and inward edge margin over a surface outline and reports outside distance on miss", () => {
    // Desk top spans x in [0.5, 1.5], z in [1.7, 2.3], y = 0.75.
    const over = readHumanObjectOverSurface(context, {
      prop: "desk",
      site: "top",
      time: 0,
      target: {
        type: "world",
        transform: { position: { x: 1.35, y: 0.95, z: 2.0 }, rotation: identity },
      },
    });
    assert.equal(over.success, true);
    if (over.success) {
      assert.ok(nclose(over.height, 0.2, 1e-12));
      assert.ok(nclose(over.inside, 0.15, 1e-12));
    }

    const outside = readHumanObjectOverSurface(context, {
      prop: "desk",
      site: "top",
      time: 0,
      target: {
        type: "world",
        transform: { position: { x: 1.75, y: 0.85, z: 2.0 }, rotation: identity },
      },
    });
    assert.equal(outside.success, false);
    if (!outside.success) {
      assert.equal(outside.kind, "reach");
      assert.equal(outside.axis, "target");
      assert.ok(nclose(Number(outside.value), 0.25, 1e-12));
    }
  });
});
