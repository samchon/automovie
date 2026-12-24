import esbuild from "esbuild";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterAll, beforeAll, describe, test } from "vitest";

import type { IWorkKinds } from "./IWorkKinds";
import { openWorkThreads } from "./openWorkThreads";

describe("openWorkThreads", (): void => {
  let folder: string;
  let file: string;
  beforeAll(async (): Promise<void> => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-work-threads-"));
    file = path.join(folder, "thread.cjs");
    await esbuild.build({
      stdin: {
        contents: `import { threadId, workerData } from "node:worker_threads";
import { serveWorkThread } from "./serveWorkThread";

serveWorkThread({
  scale: (factor) => (item) => {
    for (const end = performance.now() + 5; performance.now() < end; );
    if (item === -1) throw new RangeError("minus one");
    return { by: threadId, value: factor * item };
  },
}, workerData);`,
        resolveDir: __dirname,
      },
      bundle: true,
      platform: "node",
      format: "cjs",
      outfile: file,
    });
  });
  afterAll((): void => fs.rmSync(folder, { recursive: true, force: true }));

  /** The caller's own work leaves time for the threads. */
  const kinds: IWorkKinds = {
    scale:
      (factor: number) =>
      (item: number): IScaled => {
        for (const end: number = performance.now() + 5; performance.now() < end; );
        return { by: 0, value: factor * item };
      },
  };

  test("answers in the order of the items, whoever does them", (): void => {
    const { divide, close } = openWorkThreads(file, kinds, 2);
    try {
      const double = divide("scale", 2);
      const triple = divide("scale", 3);
      const workers: Set<number> = new Set();
      for (let round: number = 0; round < 200 && workers.size < 3; ++round)
        for (const [factor, run] of [[2, double], [3, triple]] as const) {
          const items: number[] = Array.from({ length: 9 }, (_: unknown, i: number): number => round + i);
          const answers: IScaled[] = run(items) as IScaled[];
          assert.deepEqual(answers.map(({ value }): number => value), items.map((item): number => factor * item));
          for (const { by } of answers) workers.add(by);
        }
      assert.equal(workers.size, 3);
    } finally {
      close();
    }
  });

  test("throws what a thread threw", (): void => {
    const { divide, close } = openWorkThreads(file, kinds, 1);
    try {
      const run = divide("scale", 1);
      assert.throws((): void => {
        // The caller answers -1 itself without an error until the thread has started.
        for (let round: number = 0; round < 400; ++round) run([-1, -1, -1, -1]);
      }, /minus one/u);
      assert.deepEqual((run([1, 2, 3]) as IScaled[]).map(({ value }): number => value), [1, 2, 3]);
    } finally {
      close();
    }
  });

  test("works alone without threads, and refuses unknown work", (): void => {
    const { divide, close } = openWorkThreads(file, kinds, 0);
    assert.deepEqual(divide("scale", 2)([1, 2]), [{ by: 0, value: 2 }, { by: 0, value: 4 }]);
    assert.throws((): unknown => divide("other", 2), /other/u);
    close();
  });
});

interface IScaled {
  readonly by: number;
  readonly value: number;
}
