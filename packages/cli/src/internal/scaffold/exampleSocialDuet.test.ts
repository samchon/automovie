import { describe, test } from "vitest";

import * as socialDuet from "../../../scaffold/production/src/examples/socialDuet";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

describe("the examples of a new production", (): void => {
  test("socialDuet admits its declarations, schedule, and opening-pose staging", (): void => {
    compileShippedExample("socialDuet", socialDuet);
  });
});
