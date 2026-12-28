import type {
  IAutoMovieCompilerStaging,
  IAutoMovieCompilerStorage,
  IAutoMovieStaging,
  IAutoMovieStagingReportStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { createStorage } from "../test/createStorage";

test("coordinate tracks keep their order and follow the current declaration through an archive", async (): Promise<void> => {
  function stage(line: number): IAutoMovieStaging {
    return {
      ...createBarrierStaging(),
      end: { type: "instant", id: "open/done" },
      statements: [{
        type: "group", id: "open", location: { file: "barrier.ts", line, column: 3 },
        statements: [
          { type: "instant", id: "begin", at: { type: "second", second: 0 }, location: { file: "barrier.ts", line: line + 1, column: 5 } },
          { type: "group", id: "turn", statements: [] },
        ],
        tracks: {
          body: "barrier", from: "begin", end: "done", into: "turn", prefix: "axis", ramp: 0,
          source: {
            type: "samples", samples: [{ second: 0, number: 0 }, { second: 2, number: 1 }],
            reads: [{ of: "hinge", axis: "lift", owned: true, rows: [{ number: 0, value: 0 }, { number: 1, value: 50 }] }],
          },
        },
      }],
    };
  }
  const storage: IAutoMovieCompilerStorage = createStorage();
  function identity(): IAutoMovieCompilerStorage.IIdentity {
    return {
      productionDigest: "tracks", compilerDigest: "archive", runtime: "node", platform: "win32", architecture: "x64",
    };
  }
  const runs: string[] = [];
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    identity,
    observe({ type, name }) {
      if (type === "execute") runs.push(name);
    },
  });
  const reload: AutoMovieCompiler = new AutoMovieCompiler({ identity });
  try {
    const request: IAutoMovieCompilerStaging.IRequest = { staging: "barrier" };
    assert.ok(compiler.replace([stage(10)]).success);
    const first: ReturnType<IAutoMovieCompilerStaging["report"]> = compiler.staging.report(request);
    const stored: Awaited<ReturnType<IAutoMovieCompilerStaging["keep"]>> = await compiler.staging.keep(request, storage);
    assert.ok(first.success && stored.success);
    assert.deepEqual(first.value, stored.value.compilation.report);
    assert.deepEqual(first.value.statements.map(({ statement, location }: IAutoMovieStagingReportStatement): [string, number | undefined] => [statement.path.join("/"), location?.line]), [
      ["open/begin", 11], ["open/done", 10], ["open/turn/axis0", 10],
    ]);
    // A second request locates nothing. A line that moved locates once and compiles nothing.
    const asked = (): readonly string[] => {
      runs.length = 0;
      const { value: compiled } = compiler.staging.compile(request);
      const { value: report } = compiler.staging.report(request);
      assert.deepEqual(report, compiled!.report);
      return [...runs].sort();
    };
    const located: readonly string[] = ["stagingCompilation.located", "stagingCompilation.locatedReport"];
    assert.ok(asked().includes(located[0]!));
    assert.deepEqual(asked(), []);
    assert.ok(compiler.update(stage(30)).success);
    assert.ok(reload.replace([stage(30)]).success);
    assert.deepEqual(asked(), located);
    const moved: ReturnType<IAutoMovieCompilerStaging["compile"]> = compiler.staging.compile(request);
    const restored: Awaited<ReturnType<IAutoMovieCompilerStaging["keep"]>> = await reload.staging.keep(request, storage);
    assert.ok(moved.success && restored.success);
    assert.equal(restored.value.type, "restored");
    assert.deepEqual(restored.value.compilation, moved.value);
    assert.deepEqual(moved.value.motion, stored.value.compilation.motion);
    assert.deepEqual(moved.value.report, {
      ...first.value,
      statements: first.value.statements.map((row: IAutoMovieStagingReportStatement): IAutoMovieStagingReportStatement => ({
        ...row, location: { ...row.location!, line: row.location!.line + 20 },
      })),
    });
  } finally {
    compiler.close();
    reload.close();
  }
});
