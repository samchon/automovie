import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHostOption } from "../command/IHostOption";
import { splitPageHostOptions } from "./splitPageHostOptions";

/** A host option that needs a value. */
function valued(name: string): IHostOption {
  return { name, value: "<text>", text: "" };
}

test("page option splitting preserves request order and isolates consumer mutation", () => {
  const input: Map<string, string> = new Map([
    ["source", "first"],
    ["backend", "gpu"],
    ["view", "front"],
    ["module", " subject.ts "],
  ]);
  const { request, taken } = splitPageHostOptions(
    input,
    [valued("module"), valued("backend"), valued("missing")],
    "Capture",
  );
  assert.deepEqual(
    [...taken],
    [
      ["module", " subject.ts "],
      ["backend", "gpu"],
    ],
  );
  assert.deepEqual(
    [...request],
    [
      ["source", "first"],
      ["view", "front"],
    ],
  );
  request.set("view", "top");
  assert.equal(input.get("view"), "front");
  assert.equal(input.get("module"), " subject.ts ");
});

test("only a configured host option refuses a blank value", () => {
  const input: Map<string, string> = new Map([
    ["query", " "],
    ["port", "\t"],
  ]);
  assert.throws(() => splitPageHostOptions(input, [valued("port")], "Inspect"), {
    message: "Inspect option --port needs a value",
  });
  assert.deepEqual(
    [...splitPageHostOptions(input, [valued("module")], "Inspect").request],
    [
      ["query", " "],
      ["port", "\t"],
    ],
  );
});
