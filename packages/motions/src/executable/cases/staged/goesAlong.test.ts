import { test } from "vitest";

import { assertNear } from "../../../internal/test/staging/assertNear";
import { goesAlong } from "./goesAlong";

test("a walk lasts until its last landing, at one pace or at a pace of each step", (): void => {
  // The weight goes over for 0.35 s. The first foot is in the air for 0.78 of its step, and each later landing comes one step after.
  assertNear(goesAlong.lasts({ steps: 3, seconds: 0.5 }), 0.35 + 0.39 + 0.5 + 0.5, "even steps");
  assertNear(goesAlong.lasts({ steps: 3, seconds: 0.5, paces: [1, 0.7] }), 0.35 + 0.78 + 0.7 + 0.5, "steps of their own pace");
});
