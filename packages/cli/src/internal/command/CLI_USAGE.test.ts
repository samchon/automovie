import assert from "node:assert/strict";
import { test } from "vitest";

import { CAPTURE_OPTIONS } from "../capture/CAPTURE_OPTIONS";
import { INSPECT_HOST_OPTIONS } from "../inspect/INSPECT_HOST_OPTIONS";
import { CHECK_OPTIONS } from "../production/check/CHECK_OPTIONS";
import { RENDER_OPTIONS } from "../render/RENDER_OPTIONS";
import { REVIEW_OPTIONS } from "../review/REVIEW_OPTIONS";
import { CLI_USAGE } from "./CLI_USAGE";

test("names every option the capture, inspect, check, render and review commands admit", (): void => {
  const missing: string[] = [
    ...CAPTURE_OPTIONS,
    ...INSPECT_HOST_OPTIONS,
    ...Object.keys(CHECK_OPTIONS),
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

test("describes every check option in its own entry under Options", (): void => {
  const lines: string[] = CLI_USAGE.split("\n");
  for (const name of Object.keys(CHECK_OPTIONS)) {
    const start: number = lines.findIndex((line: string): boolean => new RegExp(`^ {2}--${name} `, "u").test(line));
    assert.notEqual(start, -1, `--${name} has no entry`);
    // An entry runs to the next line that does not continue its indented text.
    const next: number = lines.findIndex((line: string, index: number): boolean => index > start && /^ {0,2}\S/u.test(line));
    const entry: string = lines.slice(start, next === -1 ? lines.length : next).join(" ");
    assert.match(entry, /\bcheck: /u, `--${name}`);
  }
});
