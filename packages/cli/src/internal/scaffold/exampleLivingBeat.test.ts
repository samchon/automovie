import { describe, test } from "vitest";

import * as livingBeat from "../../../scaffold/production/src/examples/livingBeat";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

describe("the examples of a new production", (): void => {
  test("livingBeat reaches everything it declares", (): void => {
    compileShippedExample("livingBeat", livingBeat);
  });
});
