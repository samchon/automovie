import assert from "node:assert/strict";
import { channel, type Channel } from "node:diagnostics_channel";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { runTestCommand } from "./runTestCommand";

/** Run the suite with both output streams captured, times masked. */
async function run(
  root: string,
  args: string[] = [],
): Promise<{ status: number; stdout: string; stderr: string }> {
  let stdout: string = "";
  let stderr: string = "";
  const status: number = await runTestCommand(
    root,
    args,
    (text: string): void => {
      stdout += text;
    },
    (text: string): void => {
      stderr += text;
    },
  );
  return {
    status,
    stdout: stdout
      .replace(/\(\d+ ms\)/gu, "(t ms)")
      .replace(/in \d+ ms/gu, "in t ms"),
    stderr,
  };
}

describe("runTestCommand", () => {
  test("runs every test_ export of the selected files in path and name order and counts failures", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await write(
        root,
        "b/test_beta.ts",
        "export function test_b(): void {}\n",
      );
      await write(
        root,
        "a/test_alpha.ts",
        [
          "export const test_value = 1;",
          "export function helper(): void { throw new Error('not a case'); }",
          "export function test_z(): void {}",
          "export async function test_a(): Promise<void> { throw new Error('a failed'); }",
          "",
        ].join("\n"),
      );
      const { status, stdout, stderr } = await run(root);
      assert.equal(status, 1);
      assert.equal(
        stdout,
        "FAIL test_a (t ms)\nPASS test_z (t ms)\nPASS test_b (t ms)\n2/3 passed in t ms\n",
      );
      assert.match(stderr, /^test_a\nError: a failed\n/u);
    });
  });

  test("reports a file that fails to import and still runs the rest", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await write(root, "test_broken.ts", "throw new Error('cannot load');\n");
      await write(
        root,
        "test_fine.ts",
        "export function test_fine(): void {}\n",
      );
      const { status, stdout, stderr } = await run(root);
      assert.equal(status, 1);
      assert.equal(
        stdout,
        "FAIL test/features/test_broken.ts (import)\nPASS test_fine (t ms)\n1/2 passed in t ms\n",
      );
      assert.match(stderr, /^test\/features\/test_broken\.ts\nError: cannot load/u);
    });
  });

  test("an interruption ends the run at the case that waits, without reporting it or the rest", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const running: Channel = channel("automovie.test.testing.running");
      const cases: unknown[] = [];
      const written: string[] = [];
      const controller: AbortController = new AbortController();
      const reason: Error = new Error("Interrupted by SIGINT.");
      function observe(name: unknown): void {
        cases.push(name);
        controller.abort(reason);
      }
      await write(
        root,
        "test_pending.ts",
        [
          'import { channel } from "node:diagnostics_channel";',
          'const running = channel("automovie.test.testing.running");',
          'const later = () => new Promise((resolve) => setImmediate(resolve));',
          'export async function test_first() { running.publish("first"); await later(); }',
          'export async function test_second() { running.publish("second"); await later(); }',
          "",
        ].join("\n"),
      );
      running.subscribe(observe);
      try {
        await assert.rejects(
          runTestCommand(
            root,
            [],
            (text: string): void => void written.push(text),
            (text: string): void => void written.push(text),
            controller.signal,
          ),
          (error: unknown): boolean => error === reason,
        );
      } finally {
        running.unsubscribe(observe);
      }
      assert.deepEqual(cases, ["first"]);
      assert.deepEqual(written, []);
    });
  });

  test("runs only the selected files", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await write(root, "test_one.ts", "export function test_one(): void {}\n");
      await write(
        root,
        "test_two.ts",
        "export function test_two(): void { throw new Error('unselected'); }\n",
      );
      const { status, stdout } = await run(root, ["--include", "test_one"]);
      assert.equal(status, 0);
      assert.equal(stdout, "PASS test_one (t ms)\n1/1 passed in t ms\n");
    });
  });

  test("refuses an empty suite", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const message: string = `No test file matches test/features/**/test_*.ts in ${root}. Add a test, or set automovie.tests in package.json to the patterns of the test files.`;
      await assert.rejects(runTestCommand(root, []), { message });
      // Declaration files and other names are not test files.
      await write(root, "test_types.d.ts", "export {};\n");
      await write(
        root,
        "helper.ts",
        "export function test_hidden(): void {}\n",
      );
      await assert.rejects(runTestCommand(root, []), { message });
    });
  });

  test("fails a selected file that exports no case and names it", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await write(root, "test_empty.ts", "export const test_value = 1;\n");
      await write(root, "test_fine.ts", "export function testFine(): void {}\n");
      const { status, stdout, stderr } = await run(root);
      assert.equal(status, 1);
      assert.equal(
        stdout,
        "FAIL test/features/test_empty.ts (import)\nPASS testFine (t ms)\n1/2 passed in t ms\n",
      );
      assert.match(stderr, /test_empty\.ts exports no test\./u);
    });
  });

  test("runs the files the production's manifest names, wherever they are", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await fs.writeFile(
        path.join(root, "package.json"),
        '{"type":"module","automovie":{"tests":["checks/**/*.test.ts"]}}',
      );
      await write(root, "test_old.ts", "export function test_old(): void {}\n");
      await fs.mkdir(path.join(root, "checks", "deep"), { recursive: true });
      await fs.writeFile(
        path.join(root, "checks", "deep", "walk.test.ts"),
        "export function test_walk(): void {}\n",
      );
      const { status, stdout } = await run(root);
      assert.equal(status, 0);
      assert.equal(stdout, "PASS test_walk (t ms)\n1/1 passed in t ms\n");
    });
  });

  test("refuses patterns that are not a list", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await fs.writeFile(
        path.join(root, "package.json"),
        '{"automovie":{"tests":"checks"}}',
      );
      await assert.rejects(
        runTestCommand(root, []),
        /automovie\.tests must be a list of glob patterns/u,
      );
    });
  });
});

async function write(root: string, file: string, text: string): Promise<void> {
  const target: string = path.join(
    root,
    "test",
    "features",
    ...file.split("/"),
  );
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, text);
}

async function withProduction(
  run: (root: string) => Promise<void>,
): Promise<void> {
  const root: string = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), "automovie-tests-")),
  );
  try {
    await fs.writeFile(
      path.join(root, "package.json"),
      '{"name":"film","type":"module"}',
    );
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
