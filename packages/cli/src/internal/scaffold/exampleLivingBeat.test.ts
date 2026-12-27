import { describe, test } from "vitest";

import * as livingBeat from "../../../scaffold/production/src/examples/livingBeat";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

describe("the examples of a new production", (): void => {
  test("livingBeat admits its declarations, schedule, and opening-pose staging", (): void => {
    compileShippedExample("livingBeat", livingBeat);
  });
});
