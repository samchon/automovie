import assert from "node:assert/strict";
import { test } from "vitest";

import { CAPTURE_OPTIONS } from "../capture/CAPTURE_OPTIONS";
import { INSPECT_HOST_OPTIONS } from "../inspect/INSPECT_HOST_OPTIONS";
import { RENDER_OPTIONS } from "../render/RENDER_OPTIONS";
import { REVIEW_OPTIONS } from "../review/REVIEW_OPTIONS";
import { CLI_USAGE } from "./CLI_USAGE";

test("names every option the capture, inspect, render and review commands admit", (): void => {
  const missing: string[] = [
    ...CAPTURE_OPTIONS,
    ...INSPECT_HOST_OPTIONS,
    ...RENDER_OPTIONS,
    ...REVIEW_OPTIONS,
  ].filter(
    (name: string): boolean =>
      new RegExp(`--${name}(?![a-z-])`, "u").test(CLI_USAGE) === false,
  );
  assert.deepEqual(missing, []);
  // The pick options are documented for review, not only for capture.
  assert.match(CLI_USAGE, /^ {2}--pick {10}review/mu);
  assert.match(CLI_USAGE, /^ {2}--props {9}capture, inspect, render, review:/mu);
  // Render admits two request keys beside its own options.
  assert.match(CLI_USAGE, /^ {2}automovie render .*--subject .*--passes /mu);
});
