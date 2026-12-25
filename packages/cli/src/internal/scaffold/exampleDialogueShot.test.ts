import { describe, test } from "vitest";

import * as dialogueShot from "../../../scaffold/production/src/examples/dialogueShot";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

describe("the examples of a new production", (): void => {
  test("dialogueShot reaches everything it declares", (): void => {
    compileShippedExample("dialogueShot", dialogueShot);
  });
});
