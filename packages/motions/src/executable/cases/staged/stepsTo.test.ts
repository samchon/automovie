import { test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { stepsTo } from "./stepsTo";

test("steps to marks last until the last landing, and a stated wait takes the place of the usual one", (): void => {
  const to = onPart("tread", "top");
  // The weight goes over for 0.35 s, a foot is in the air for 0.78 of 0.6 s, and both feet bear for the rest of it.
  assertNear(stepsTo.lasts({ seconds: 0.6, steps: [{ side: "left", to }, { side: "right", to }] }), 0.35 + 0.468 + 0.132 + 0.468, "two steps");
  assertNear(stepsTo.lasts({ seconds: 0.6, steps: [{ side: "left", to, waits: 1 }, { side: "right", to, waits: 0.5 }] }), 1 + 0.468 + 0.5 + 0.468, "two steps that wait");
});
