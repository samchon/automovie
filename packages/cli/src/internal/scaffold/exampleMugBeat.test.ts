import { describe, test } from "vitest";

import * as mugBeat from "../../../scaffold/production/src/examples/mugBeat";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

describe("the examples of a new production", (): void => {
  test("mugBeat admits its declarations, schedule, and opening-pose staging", (): void => {
    compileShippedExample("mugBeat", mugBeat);
  });
});
