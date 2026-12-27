import { describe, test } from "vitest";

import * as greetingBeat from "../../../scaffold/production/src/examples/greetingBeat";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

describe("the examples of a new production", (): void => {
  test("greetingBeat admits its declarations, schedule, and opening-pose staging", (): void => {
    compileShippedExample("greetingBeat", greetingBeat);
  });
});
