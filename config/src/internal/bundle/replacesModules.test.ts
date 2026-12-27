import assert from "node:assert/strict";
import { test } from "vitest";

import { replacesModules } from "./replacesModules.ts";

test("leaves each file that may replace a module to Vitest's own loader", (): void => {
  for (const code of [
    'import { vi } from "vitest"; vi.mock("./a");',
    'import { vi as mocker } from "vitest"; mocker.doMock("./a");',
    'import { vitest } from "vitest"; vitest.resetModules();',
    'import { vi } from "vitest"; vi.unmock("./a");',
    'import * as v from "vitest"; v.vi.doMock("./a");',
    'import { vi } from "vitest"; const { mock } = vi; mock("./a");',
    'import { vi } from "vitest"; vi["mock"]("./a");',
    'import { vi } from "vitest"; use({ vi });',
    'import * as v from "vitest"; const { vi } = v; vi.mock("./a");',
    'import { vi } from "vitest"; vi.memberOfALaterVersion();',
  ])
    assert.ok(replacesModules(code), code);
});

test("bundles a file that replaces no module", (): void => {
  for (const code of [
    'import { test, vi } from "vitest"; // vi.mock("./a")\ntest("a", () => { vi.fn(); vi.spyOn(console, "log"); });',
    'import * as v from "vitest"; v.test("a", () => v.vi.fn());',
    'import { vi } from "./other"; vi.mock("./a");',
    'import { vi } from "vitest"; read({ vi: 1 }).vi.mock; vi.fn();',
    'console.log("vi.mock");',
  ])
    assert.ok(!replacesModules(code), code);
});
