import type { IAutoMovieBuiltRoute } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { remedy } from "./remedy";

const PROPS = { radius: 0.3, height: 1.8 } as IAutoMovieBuiltRoute.IProps;
const blocker = (fields: object): IAutoMovieBuiltRoute.IBlocker => fields as IAutoMovieBuiltRoute.IBlocker;

void test("prescribes the width, headroom or opening second each blocker needs", (): void => {
  assert.equal(
    remedy(blocker({ type: "narrow-connector", connector: "stair", width: 0.45 }), PROPS),
    'widen connector "stair" to at least 0.6 m (it is 0.45 m)',
  );
  assert.equal(
    remedy(blocker({ type: "low-connector", connector: "stair", clearHeight: 1.5 }), PROPS),
    'raise connector "stair" to at least 1.8 m clear (it is 1.5 m), or plan for a shorter mover',
  );
  assert.equal(
    remedy(blocker({ type: "closed-connector", connector: "lift", availableFrom: 4 }), PROPS),
    'plan the route at second 4 or later, when connector "lift" opens',
  );
  assert.equal(
    remedy(blocker({ type: "cramped-landing", connector: "stair", space: "hall" }), PROPS),
    'leave clear floor at least 0.3 m deep beside connector "stair" in space "hall"',
  );
  assert.equal(
    remedy(blocker({ type: "opening-without-connector", opening: "door", from: "hall", to: "room" }), PROPS),
    'declare a passage connector through opening "door" from space "hall" to space "room"',
  );
});
