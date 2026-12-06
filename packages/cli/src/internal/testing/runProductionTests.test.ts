import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { runProductionTests } from "./runProductionTests";

/** Run the suite with both output streams captured, times masked. */
async function run(root: string, args: string[] = []): Promise<{ status: number; stdout: string; stderr: string }> {
  const out: string[] = [];
  const err: string[] = [];
  const stdout = process.stdout.write;
  const stderr = process.stderr.write;
  process.stdout.write = ((text: string): boolean => (out.push(text), true)) as typeof process.stdout.write;
  process.stderr.write = ((text: string): boolean => (err.push(text), true)) as typeof process.stderr.write;
  try {
    const status: number = await runProductionTests(root, args);
    return {
      status,
      stdout: out.join("").replace(/\(\d+ ms\)/gu, "(t ms)").replace(/in \d+ ms/gu, "in t ms"),
      stderr: err.join(""),
    };
  } finally {
    process.stdout.write = stdout;
    process.stderr.write = stderr;
  }
}

describe("runProductionTests", () => {
  test("runs every test_ export of the selected files in path and name order and counts failures", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await write(root, "b/test_beta.ts", "export function test_b(): void {}\n");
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
      await write(root, "test_fine.ts", "export function test_fine(): void {}\n");
      const { status, stdout, stderr } = await run(root);
      assert.equal(status, 1);
      assert.equal(stdout, "FAIL test_broken.ts (import)\nPASS test_fine (t ms)\n1/2 passed in t ms\n");
      assert.match(stderr, /^test_broken\.ts\nError: cannot load/u);
    });
  });

  test("runs only the selected files", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await write(root, "test_one.ts", "export function test_one(): void {}\n");
      await write(root, "test_two.ts", "export function test_two(): void { throw new Error('unselected'); }\n");
      const { status, stdout } = await run(root, ["--include", "test_one"]);
      assert.equal(status, 0);
      assert.equal(stdout, "PASS test_one (t ms)\n1/1 passed in t ms\n");
    });
  });

  test("refuses an empty suite", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const location: string = path.join(root, "test", "features");
      await assert.rejects(runProductionTests(root, []), {
        message: `No test file named test_*.ts under ${location}. Add a test before running the suite.`,
      });
      // Declaration files and other names are not test files.
      await write(root, "test_types.d.ts", "export {};\n");
      await write(root, "helper.ts", "export function test_hidden(): void {}\n");
      await assert.rejects(runProductionTests(root, []), {
        message: `No test file named test_*.ts under ${location}. Add a test before running the suite.`,
      });
      await write(root, "test_empty.ts", "export const value = 1;\n");
      await assert.rejects(runProductionTests(root, []), {
        message: "The selected files exported no test functions.",
      });
    });
  });
});

async function write(root: string, file: string, text: string): Promise<void> {
  const target: string = path.join(root, "test", "features", ...file.split("/"));
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, text);
}

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-tests-")));
  try {
    await fs.writeFile(path.join(root, "package.json"), '{"name":"film","type":"module"}');
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
