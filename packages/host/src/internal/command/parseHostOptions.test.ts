import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHostOption } from "./IHostOption";
import { parseHostOptions } from "./parseHostOptions";

const OPTIONS: readonly IHostOption[] = [
  { name: "file", value: "<file>", text: "", default: "a.ts" },
  { name: "tag", value: "<id>", text: "", repeats: true },
  { name: "run", value: null, text: "" },
];

test("keeps repeated values in order and leaves defaults to the records", (): void => {
  assert.deepEqual(
    [...parseHostOptions("work", ["--tag", "b", "--run", "--tag=a"], OPTIONS)],
    [
      ["tag", ["b", "a"]],
      ["run", []],
    ],
  );
  assert.equal(parseHostOptions("work", [], OPTIONS).size, 0);
});

test("refuses repeated, blank, unknown and positional tokens", (): void => {
  const cases: readonly [readonly string[], RegExp][] = [
    [["--file", "a", "--file", "b"], /^work takes at most one --file\.$/u],
    [["--run", "--run"], /^work takes at most one --run\.$/u],
    [["--file= "], /^work --file must not be blank\.$/u],
    [["--other"], /--other/u],
    [["a.ts"], /a\.ts/u],
  ];
  for (const [args, message] of cases)
    assert.throws(() => parseHostOptions("work", args, OPTIONS), { message });
});
