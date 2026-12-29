import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { test, vi } from "vitest";

import { bundleTests } from "./bundleTests.ts";
import { programReplacesModules } from "./programReplacesModules.ts";
import { replacesModules } from "./replacesModules.ts";

test.each([8, 16])("Isolate failed bundle inputs and skip repeated transformation and startup (%i shared imports)", async (count) => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-bundle-")));
  try {
    function write(name: string, text: string): string {
      const file = path.join(root, name + ".ts");
      fs.writeFileSync(file, text);
      return file;
    }
    const broken = write("broken", "export const invalid = ;");
    const affected = ["a", "b"].map((name) => write(name, 'export { invalid } from "./broken";'));
    write("shared", 'export const token = { value: 42 }; export * from "./barrel";');
    write("barrel", 'export * from "./shared"; export const id = 7;');
    const entries = Array.from({ length: count }, (_, i) => write("ok" + i, 'export * from "./barrel";'));
    const builds: string[] = [];
    const output = await bundleTests(process.cwd(), [...affected, ...entries], path.join(root, "out"),
      (line) => void builds.push(line));
    assert.ok(builds.length <= 2);
    const load = (entry: string) => import(pathToFileURL(output.get(entry)!).href);
    const failures = await Promise.allSettled(affected.map(load));
    const shared = await Promise.all(entries.map(load));
    assert.equal(new Set(shared.map((entry) => entry.token)).size, 1);
    for (const entry of shared) {
      assert.deepEqual(Object.keys(entry), ["id", "token"]);
      assert.deepEqual([entry.id, entry.token.value], [7, 42]);
    }
    assert.deepEqual(failures.map((result) =>
      result.status === "rejected" && result.reason instanceof SyntaxError
        ? result.reason.message : result.status,
    ), affected.map(() => `${broken}:1:24: Unexpected ";"\n    export const invalid = ;`));
  } finally {
    fs.rmSync(root, { recursive: true });
  }
});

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

test.each([8, 16])("reads each mock reference at most once across %i statements", (count) => {
  const identifier = (name: string) => ({ type: "Identifier", name });
  const declaration = {
    type: "ImportDeclaration",
    source: { type: "Literal", value: "vitest" },
    specifiers: [{ type: "ImportSpecifier", imported: identifier("vi"), local: identifier("v") }],
  };
  for (const replace of [false, true]) {
    let enumerations = 0;
    let reads = 0;
    const statements = Array.from({ length: count }, (_, index) => new Proxy({
      type: "ExpressionStatement",
      get expression() {
        ++reads;
        return {
          type: "MemberExpression", object: identifier("v"),
          property: identifier(replace && index === 0 ? "mock" : "fn"),
        };
      },
    }, {
      ownKeys(target) {
        ++enumerations;
        return Reflect.ownKeys(target);
      },
    }));
    assert.equal(programReplacesModules({ type: "Program", body: statements }), false);
    assert.deepEqual([reads, enumerations], [0, 0]);
    assert.equal(programReplacesModules({ type: "Program", body: [declaration, ...statements] }), replace);
    assert.ok(reads <= count && enumerations <= count);
  }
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
