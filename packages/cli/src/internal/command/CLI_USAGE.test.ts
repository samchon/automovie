import assert from "node:assert/strict";
import { test } from "vitest";

import { REVIEW_OPTIONS } from "../review/REVIEW_OPTIONS";
import { CLI_USAGE } from "./CLI_USAGE";

test("names every option the review command admits", (): void => {
  const missing: string[] = REVIEW_OPTIONS.filter(
    (name: string): boolean =>
      new RegExp(`--${name}(?![a-z-])`, "u").test(CLI_USAGE) === false,
  );
  assert.deepEqual(missing, []);
  // The pick options are documented for review, not only for capture.
  assert.match(CLI_USAGE, /^ {2}--pick {10}review/mu);
  assert.match(CLI_USAGE, /^ {2}--props {9}capture, inspect, render, review:/mu);
});
