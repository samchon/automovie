import assert from "node:assert/strict";
import { test, vi } from "vitest";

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

test("walks the syntax tree without Object.entries tuple allocations", (): void => {
  const statements: string = Array.from(
    { length: 25 },
    (_: unknown, i: number): string =>
      `const x${i} = { a: ${i} + 1, b: [1, 2, 3] }; vi.fn();`,
  ).join("\n");
  const clean: string = `import { vi } from "vitest";\n${statements}`;
  const mocked: string = `${clean}\nvi.mock("./a");`;
  const spy = vi.spyOn(Object, "entries");
  try {
    assert.equal(replacesModules(clean), false);
    assert.equal(spy.mock.calls.length, 0);
    // Control: adding a module replacement still returns true with zero Object.entries calls.
    assert.equal(replacesModules(mocked), true);
    assert.equal(spy.mock.calls.length, 0);
  } finally {
    spy.mockRestore();
  }
});
