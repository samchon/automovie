import type { IAutoMovieAffordance, IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { testAffordance } from "../../../../../test/src/support/motions/testAffordance";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { frameAffordanceDistance } from "./frameAffordanceDistance";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("frameAffordanceDistance", () => {
  test("returns the signed distance along an affordance's declared length from its middle", () => {
    const bar: IAutoMovieAffordance = testAffordance(
      "rail",
      "handle",
      { x: 0, y: 1, z: 0 },
      IDENTITY,
      { length: 0.8 },
    );
    const context: Pick<IAutoMovieMotionHumanActionContext, "prop"> = {
      prop: () => ({
        prop: {
          subject: "bar",
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
          points: {},
          affordances: [bar],
          shapes: [],
        },
        frame: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY }),
      }),
    };
    // Share in [-0.5, 0.5]: 0 -> middle (0 m); 0.25 -> +0.2 m; -0.5 -> -0.4 m.
    assert.ok(nclose(frameAffordanceDistance(context, "bar", "rail", 0), 0, 1e-12));
    assert.ok(nclose(frameAffordanceDistance(context, "bar", "rail", 0.25), 0.2, 1e-12));
    assert.ok(nclose(frameAffordanceDistance(context, "bar", "rail", -0.5), -0.4, 1e-12));
  });
});
