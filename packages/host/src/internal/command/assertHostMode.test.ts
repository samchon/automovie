import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHostMode } from "./IHostMode";
import type { IHostOption } from "./IHostOption";
import { assertHostMode } from "./assertHostMode";

test("a mode refuses the first name that neither a record nor its request gives it", (): void => {
  const draw: IHostMode = { name: "--draw", request: null };
  const list: IHostMode = { name: "--list", request: ["subject"] };
  const options: readonly IHostOption[] = [
    { name: "out", value: "<dir>", text: "" },
    { name: "limit", value: "<n>", text: "", modes: [list] },
    { name: "scale", value: "<n>", text: "", modes: [draw] },
  ];
  assertHostMode("Paint", draw, options, ["out", "scale", "subject", "at"]);
  assertHostMode("Paint", list, options, ["out", "limit", "subject"]);
  const cases: readonly [IHostMode, readonly string[], string][] = [
    [draw, ["out", "limit"], "Paint --draw takes no --limit"],
    [list, ["scale", "at"], "Paint --list takes no --scale"],
    [list, ["subject", "at"], "Paint --list takes no --at"],
  ];
  for (const [mode, given, message] of cases)
    assert.throws(
      (): void => assertHostMode("Paint", mode, options, given),
      { message },
    );
});
