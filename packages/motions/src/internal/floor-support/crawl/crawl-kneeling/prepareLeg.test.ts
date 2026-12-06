import type { IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../../test/src/support/unit";
import { prepareLeg } from "./prepareLeg";

describe("prepareLeg", () => {
  test("places the tucked foot at its offset from the knee, bending the leg toward the knee", () => {
    const placed: IAutoMovieVector3[] = [];
    const place = (at: IAutoMovieVector3): IAutoMovieMotionHumanFoot.IPlacement => {
      placed.push(at);
      return { ankle: { x: at.x, y: at.y + 0.1, z: at.z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    };
    const contact: IAutoMovieVector3 = { x: 0, y: -0.05, z: 0.12 };
    const leg = prepareLeg(
      {
        offset: { x: 0.01, y: -0.06, z: -0.4 },
        foot: { at: { x: 0.11, y: 0, z: 0.1 }, heading: 0, pitch: -60, toes: 60, planted: true },
      },
      place,
      contact,
    );
    const knee: IAutoMovieVector3 = { x: 0.1, y: 0.06, z: 0.5 };
    const goal = leg(knee);
    assert.equal(placed.length, 1);
    assert.ok(vclose(placed[0]!, { x: 0.11, y: 0, z: 0.1 }, 1e-12));
    assert.ok(vclose(goal.point, { x: 0.11, y: 0.1, z: 0.1 }, 1e-12));
    assert.deepEqual(goal.bend, knee);
    assert.deepEqual(goal.contact, contact);
    // Each goal owns its contact, so a reader cannot change the prepared one.
    assert.notEqual(goal.contact, contact);
  });
});
