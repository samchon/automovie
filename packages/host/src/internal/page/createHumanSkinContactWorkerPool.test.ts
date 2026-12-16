import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import * as path from "node:path";
import { BroadcastChannel } from "node:worker_threads";
import { describe, test } from "vitest";

import esbuild from "esbuild";

import { AutoMovieCoreMath } from "@automovie/core";
import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { ISyntheticPieceTask } from "../test/ISyntheticPieceTask";
import type { ISyntheticSampleWave } from "../test/ISyntheticSampleWave";
import type { IHumanSkinContactBakeContext } from "./IHumanSkinContactBakeContext";
import type { IHumanSkinContactExecutor } from "./IHumanSkinContactExecutor";
import type { IHumanSkinContactFieldTask } from "./IHumanSkinContactFieldTask";
import type { IHumanSkinContactFitInput } from "./IHumanSkinContactFitInput";
import type { IHumanSkinContactSampleRequest } from "./IHumanSkinContactSampleRequest";
import type { IHumanSkinContactSampleResult } from "./IHumanSkinContactSampleResult";
import type { IHumanSkinContactWorkerDispatch } from "./IHumanSkinContactWorkerDispatch";
import type { IHumanSkinContactWorkerJoin } from "./IHumanSkinContactWorkerJoin";
import type { IHumanSkinContactWorkerPool } from "./IHumanSkinContactWorkerPool";
import type { IHumanSkinContactWorkerPoolProfile } from "./IHumanSkinContactWorkerPoolProfile";
import { createHumanSkinContactWorkerPool } from "./createHumanSkinContactWorkerPool";
import { createHumanSkinContactWorkerPoolProfile } from "./createHumanSkinContactWorkerPoolProfile";
import { resolveContactWorkerCount } from "./resolveContactWorkerCount";
import { resolveContactWorkerResourceLimits } from "./resolveContactWorkerResourceLimits";

/** Pure in-process dispatcher matching the bundled worker script bitwise. */
function createSyntheticDispatch(): IHumanSkinContactWorkerDispatch {
  let basePositions: ArrayLike<number> | null = null;
  let rejectClear: boolean = false;
  let partialClear: boolean = false;
  const emptySingleton: IHumanSkinContactSampleResult = {
    vertices: new Int32Array(0),
    shifts: new Float64Array(0),
  };
  const scratchVertices: Int32Array = new Int32Array([99, 10, 11, 99]);
  const scratchShifts: Float64Array = new Float64Array([
    99, 0.25, -0.5, 0.75, -0.125, 0.5, -0.25, 99,
  ]);
  const sharedVertices: Int32Array<SharedArrayBuffer> = new Int32Array(
    new SharedArrayBuffer(8),
  );
  sharedVertices.set([4, 5]);
  const sharedShifts: Float64Array<SharedArrayBuffer> = new Float64Array(
    new SharedArrayBuffer(48),
  );
  sharedShifts.set([0.1, 0.2, 0.3, -0.1, -0.2, -0.3]);
  return {
    fitRegions(
      input: IHumanSkinContactFitInput,
    ): (IAutoMovieImplicitRegion | null)[] {
      if (input.tasks[0]?.samples === 9995) return [];
      if (input.tasks[0]?.samples === 9994) return [null, null];
      if (input.tasks[0]?.samples === 9993) return new Array(1);
      if (input.tasks[0]?.samples === 9992) return [null];
      return input.tasks.map(
        (task: IHumanSkinContactFieldTask): IAutoMovieImplicitRegion => {
          const v: number = task.vertices[0]!;
          const radius: number = AutoMovieCoreMath.pow(
            input.positions[3 * v]! + input.positions[3 * v + 1]! + 1,
            1.35,
          );
          return {
            centres: [
              input.positions[3 * v]!,
              input.positions[3 * v + 1]!,
              input.positions[3 * v + 2]!,
            ],
            alphas: [1],
            betas: [0, 0, 0],
            radius,
            bounds: [0, 0, 0, radius, radius, radius],
          };
        },
      );
    },
    initBake(context: IHumanSkinContactBakeContext): void {
      if (basePositions !== null) throw new Error("stale context");
      basePositions = context.positions;
      rejectClear = context.clearance === -3;
      partialClear = context.clearance === -4;
      if (context.clearance === -5) throw new Error("partial init");
    },
    sampleWave(
      requests: readonly IHumanSkinContactSampleRequest[],
    ): IHumanSkinContactSampleResult[] {
      if (basePositions === null) throw new Error("missing bake context");
      if (requests[0]?.angle === 7999) return [];
      if (requests[0]?.angle === 7998) return [emptySingleton, emptySingleton];
      if (requests[0]?.angle === 7997) return new Array(1);
      const waveAliased: IHumanSkinContactSampleResult = {
        vertices: new Int32Array([7]),
        shifts: new Float64Array([0.5, -0.25, 0.125]),
      };
      return requests.map(
        (
          request: IHumanSkinContactSampleRequest,
        ): IHumanSkinContactSampleResult => {
          if (request.angle < 0)
            throw new Error("negative test angle rejected");
          if (request.angle === 8001) return emptySingleton;
          if (request.angle === 8002)
            return {
              vertices: scratchVertices.subarray(1, 3),
              shifts: scratchShifts.subarray(1, 7),
            };
          if (request.angle === 8003) return waveAliased;
          if (request.angle === 8004)
            return { vertices: sharedVertices, shifts: sharedShifts };
          const v: number = request.jobIndex;
          const x: number = basePositions![3 * v]!;
          const y: number = basePositions![3 * v + 1]!;
          const z: number = basePositions![3 * v + 2]!;
          const mag: number = AutoMovieCoreMath.pow(
            request.angle + x + y + 1,
            1.65,
          );
          return {
            vertices: new Int32Array([v, v + 1]),
            shifts: new Float64Array([
              mag,
              -mag * 0.5,
              z + mag * 0.25,
              mag * 0.125,
              0,
              -z,
            ]),
          };
        },
      );
    },
    clearBake(): void {
      if (partialClear) {
        partialClear = false;
        throw new Error("partial cleanup");
      }
      basePositions = null;
      if (rejectClear) {
        rejectClear = false;
        throw new Error("bake cleanup rejected");
      }
    },
  };
}

let cachedWorkerScript: Promise<string> | undefined;

/** Bundle a self-contained CJS worker script once per suite for real `worker_threads` tests. */
function buildWorkerScript(): Promise<string> {
  cachedWorkerScript ??= compileWorkerScript();
  return cachedWorkerScript;
}

async function compileWorkerScript(): Promise<string> {
  const runnerPath: string = JSON.stringify(
    path.join(__dirname, "runHumanSkinContactWorker").split(path.sep).join("/"),
  );
  const built = await esbuild.build({
    absWorkingDir: __dirname,
    stdin: {
      resolveDir: __dirname,
      loader: "ts",
      sourcefile: "contact-worker-test.ts",
      contents: [
        `import { resourceLimits, workerData } from "node:worker_threads";`,
        `import { AutoMovieCoreMath } from "@automovie/core";`,
        `import { runHumanSkinContactWorker } from ${runnerPath};`,
        `runHumanSkinContactWorker(() => {`,
        `  let basePositions: ArrayLike<number> | null = null;`,
        `  let clearBakeCount: number = 0;`,
        `  let rejectClear = false;`,
        `  let partialClear = false;`,
        `  const control = new Int32Array(workerData.control);`,
        `  let fitBarrier: Int32Array;`,
        `  function blockUntilCancelled(progress: Int32Array): void {`,
        `    Atomics.add(progress, 0, 1);`,
        `    Atomics.notify(progress, 0);`,
        `    if (Atomics.wait(control, 1, 0, 2000) === "timed-out") throw new Error("missing cancellation");`,
        `  }`,
        `  const emptySingleton = { vertices: new Int32Array(0), shifts: new Float64Array(0) };`,
        `  const scratchVertices = new Int32Array([99, 10, 11, 99]);`,
        `  const scratchShifts = new Float64Array([99, 0.25, -0.5, 0.75, -0.125, 0.5, -0.25, 99]);`,
        `  const sharedVertices = new Int32Array(new SharedArrayBuffer(8));`,
        `  sharedVertices.set([4, 5]);`,
        `  const sharedShifts = new Float64Array(new SharedArrayBuffer(48));`,
        `  sharedShifts.set([0.1, 0.2, 0.3, -0.1, -0.2, -0.3]);`,
        `  return {`,
        `    realizePiece({ progress, value }) {`,
        `      if (value === 0) fitBarrier = progress;`,
        `      if (value === -2 || value === -3) {`,
        `        fitBarrier = progress;`,
        `        blockUntilCancelled(progress);`,
        `        if (value === -3) process.exit(2);`,
        `        return 0;`,
        `      }`,
        `      Atomics.add(progress, 0, 1);`,
        `      Atomics.notify(progress, 0);`,
        `      if (value < 0) throw new Error("invalid piece");`,
        `      return value * value;`,
        `    },`,
        `    fitRegions(input, checkpoint) {`,
        `      if (input.tasks[0]?.samples === 9995) return [];`,
        `      if (input.tasks[0]?.samples === 9994) return [null, null];`,
        `      if (input.tasks[0]?.samples === 9993) return new Array(1);`,
        `      if (input.tasks[0]?.samples === 9992) return [null];`,
        `      return input.tasks.map((task) => {`,
        `        checkpoint?.();`,
        `        if (task.samples === 9997) blockUntilCancelled(fitBarrier);`,
        `        if (task.samples === 9996) throw new Error("claimed a cancelled task");`,
        `        if (task.samples === 9998) {`,
        `          return {`,
        `            centres: [0, 0, 0],`,
        `            alphas: [1],`,
        `            betas: [0, 0, 0],`,
        `            radius: clearBakeCount,`,
        `            bounds: [0, 0, 0, 0, 0, 0],`,
        `          };`,
        `        }`,
        `        if (task.samples === 9999) {`,
        `          return {`,
        `            centres: [0, 0, 0],`,
        `            alphas: [1],`,
        `            betas: [0, 0, 0],`,
        `            radius: resourceLimits.maxOldGenerationSizeMb ?? -1,`,
        `            bounds: [0, 0, 0, 0, 0, 0],`,
        `          };`,
        `        }`,
        `        const v = task.vertices[0]!;`,
        `        const radius = AutoMovieCoreMath.pow(input.positions[3 * v]! + input.positions[3 * v + 1]! + 1, 1.35);`,
        `        return {`,
        `          centres: [input.positions[3 * v]!, input.positions[3 * v + 1]!, input.positions[3 * v + 2]!],`,
        `          alphas: [1],`,
        `          betas: [0, 0, 0],`,
        `          radius,`,
        `          bounds: [0, 0, 0, radius, radius, radius],`,
        `        };`,
        `      });`,
        `    },`,
        `    initBake(context) {`,
        `      const id = (workerData as { workerId?: number } | null)?.workerId ?? 0;`,
        `      if (context.clearance === -2 && id === 1) throw new Error("worker 1 init-bake rejected");`,
        `      if (basePositions !== null) throw new Error("stale context");`,
        `      basePositions = context.positions;`,
        `      partialClear = context.clearance === -4 && id === 0;`,
        `      if (context.clearance === -5) throw new Error("partial init");`,
        `      rejectClear = context.clearance === -3 && id === 0;`,
        `    },`,
        `    sampleWave(requests, checkpoint) {`,
        `      if (basePositions === null) throw new Error("missing bake context");`,
        `      if (requests[0]?.angle === 7999) return [];`,
        `      if (requests[0]?.angle === 7998) return [emptySingleton, emptySingleton];`,
        `      if (requests[0]?.angle === 7997) return new Array(1);`,
        `      const waveAliased = {`,
        `        vertices: new Int32Array([7]),`,
        `        shifts: new Float64Array([0.5, -0.25, 0.125]),`,
        `      };`,
        `      return requests.map((request) => {`,
        `        checkpoint?.();`,
        `        if (request.angle === -2 || request.angle === 7996) blockUntilCancelled(fitBarrier);`,
        `        if (request.angle === 7995) throw new Error("sample continued after cancellation");`,
        `        if (request.angle === 8001) {`,
        `          if ((emptySingleton.vertices.buffer as ArrayBuffer & { detached?: boolean }).detached === true || (emptySingleton.shifts.buffer as ArrayBuffer & { detached?: boolean }).detached === true)`,
        `            throw new Error("persistent empty singleton buffer was detached");`,
        `          return emptySingleton;`,
        `        }`,
        `        if (request.angle === 8002) {`,
        `          if ((scratchVertices.buffer as ArrayBuffer & { detached?: boolean }).detached === true || (scratchShifts.buffer as ArrayBuffer & { detached?: boolean }).detached === true)`,
        `            throw new Error("reused scratch subarray buffer was detached");`,
        `          return {`,
        `            vertices: scratchVertices.subarray(1, 3),`,
        `            shifts: scratchShifts.subarray(1, 7),`,
        `          };`,
        `        }`,
        `        if (request.angle === 8003) return waveAliased;`,
        `        if (request.angle === 8004) return { vertices: sharedVertices, shifts: sharedShifts };`,
        `        if (request.angle === 9001) {`,
        `          // Schedule an uncaught async crash after returning so the pool's`,
        `          // post-ready error/exit listener handles it without crashing the parent.`,
        `          setTimeout(() => { throw new Error("uncaught worker crash after ready"); }, 10);`,
        `        }`,
        `        if (request.angle === 9002) {`,
        `          // Stall longer than the test batch timeout so Atomics.wait times out.`,
        `          const stop = Date.now() + 400;`,
        `          while (Date.now() < stop) { /* deterministic stall */ }`,
        `        }`,
        `        if (request.angle === 9003) {`,
        `          // Exit mid-batch without returning so the worker exit guard must wake Atomics.wait immediately.`,
        `          process.exit(2);`,
        `        }`,
        `        if (request.angle === 9004) {`,
        `          // Crash asynchronously while sibling worker is still running the same batch.`,
        `          setTimeout(() => { throw new Error("in-flight async worker crash"); }, 10);`,
        `        }`,
        `        if (request.angle === 9005) {`,
        `          // Keep the batch in flight long enough for the sibling worker's crash to wake waitBatch.`,
        `          const stop = Date.now() + 400;`,
        `          while (Date.now() < stop) { /* deterministic stall */ }`,
        `        }`,
        `        if (request.angle === 9006) {`,
        `          // Bypass process.on("exit") so the worker dies without writing replyPort or CTRL_FATAL,`,
        `          // exercising the unblocked monitor thread's exit wakeup during Atomics.wait.`,
        `          process.removeAllListeners("exit");`,
        `          process.exit(7);`,
        `        }`,
        `        if (request.angle < 0) throw new Error("negative test angle rejected");`,
        `        const v = request.jobIndex;`,
        `        const x = basePositions![3 * v]!;`,
        `        const y = basePositions![3 * v + 1]!;`,
        `        const z = basePositions![3 * v + 2]!;`,
        `        const mag = AutoMovieCoreMath.pow(request.angle + x + y + 1, 1.65);`,
        `        return {`,
        `          vertices: new Int32Array([v, v + 1]),`,
        `          shifts: new Float64Array([mag, -mag * 0.5, z + mag * 0.25, mag * 0.125, 0, -z]),`,
        `        };`,
        `      });`,
        `    },`,
        `    clearBake() {`,
        `      if (partialClear) {`,
        `        partialClear = false;`,
        `        throw new Error("partial cleanup");`,
        `      }`,
        `      if (basePositions !== null) ++clearBakeCount;`,
        `      basePositions = null;`,
        `      if (rejectClear) {`,
        `        rejectClear = false;`,
        `        throw new Error("bake cleanup rejected");`,
        `      }`,
        `    },`,
        `  };`,
        `});`,
      ].join("\n"),
    },
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "es2022",
    write: false,
    logLevel: "silent",
  });
  return built.outputFiles[0]!.text;
}

describe("createHumanSkinContactWorkerPool", (): void => {
  test("resolveContactWorkerCount honors explicit, env and parallelism bounds", (): void => {
    assert.equal(resolveContactWorkerCount(0, "4", 16), 0);
    assert.equal(resolveContactWorkerCount(1, "4", 16), 1);
    assert.equal(resolveContactWorkerCount(12, "4", 16), 8);
    assert.equal(resolveContactWorkerCount(undefined, "0", 16), 0);
    assert.equal(resolveContactWorkerCount(undefined, "3", 16), 3);
    assert.equal(resolveContactWorkerCount(undefined, "invalid", 1), 0);
    assert.equal(resolveContactWorkerCount(undefined, undefined, 4), 4);
    assert.equal(resolveContactWorkerCount(undefined, undefined, 32), 8);
    assert.equal(resolveContactWorkerCount(undefined, undefined, 16, 0), 0);
    assert.equal(resolveContactWorkerCount(undefined, undefined, 16, 4), 4);
    assert.equal(resolveContactWorkerCount(undefined, undefined, 2, 4), 2);
    assert.equal(resolveContactWorkerCount(6, undefined, 16, 4), 6);
    assert.equal(resolveContactWorkerCount(undefined, "6", 16, 4), 6);
  });

  test("0-worker fallback, 1 worker, 2 workers and 4 workers produce bit-identical results", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const count: number = 17;
    const positions: number[] = [];
    const normals: number[] = [];
    for (let i: number = 0; i < count; ++i) {
      positions.push(0.01 * (i + 1), 0.02 * (i + 1), -0.005 * (i + 1));
      normals.push(1, 0, 0);
    }
    const tasks: IHumanSkinContactFieldTask[] = Array.from(
      { length: count },
      (_: unknown, region: number): IHumanSkinContactFieldTask => ({
        region,
        vertices: new Int32Array([region]),
        segment: null,
        joined: [false, false],
        samples: 1,
      }),
    );
    const requests: IHumanSkinContactSampleRequest[] = Array.from(
      { length: count },
      (_: unknown, i: number): IHumanSkinContactSampleRequest => ({
        jobIndex: i,
        angle: 0.07 * (i + 1),
      }),
    );
    const context: IHumanSkinContactBakeContext = {
      positions,
      normals,
      indices: [0, 1, 2],
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(count * 4),
        weights: new Float32Array(count * 4),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(count),
      clearance: 0.001,
      skeleton: { id: "pool-test", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };

    const runWithWorkers = async (
      workerCount: number,
    ): Promise<{
      fields: (IAutoMovieImplicitRegion | null)[];
      samples: IHumanSkinContactSampleResult[];
    }> => {
      const pool: IHumanSkinContactWorkerPool =
        await createHumanSkinContactWorkerPool({
          workerCount,
          workerScript,
          eval: true,
          timeoutMs: 30_000,
          createFallbackDispatch: createSyntheticDispatch,
        });
      try {
        assert.equal(pool.workerCount, workerCount);
        return pool.runContact((executor) => {
          const input: IHumanSkinContactFitInput = { positions, normals, tasks };
          // Failure in caller work must leave no queued replies for the next
          // field batch. Cover both the single-worker and work-stealing paths.
          assert.throws(
            (): void => {
              executor.fitRegions(input, (): void => {
                throw new Error("jaw preparation failed");
              });
            },
            /jaw preparation failed/u,
          );
          let finishes: number = 0;
          const fields: (IAutoMovieImplicitRegion | null)[] = executor.fitRegions(
            input,
            (): void => {
              ++finishes;
              if (workerCount > 0)
                assert.throws(
                  (): void => { executor.fitRegions(input); },
                  /already in use/u,
                );
            },
          );
          assert.equal(finishes, 1);
          // A failed callback must drain exactly the workers dispatched for
          // the wave, including a single nonzero bucket in a larger pool.
          if (workerCount > 0)
            assert.throws(
              (): void => {
                executor.withBakeContext(
                  context,
                  (sampleWave) => sampleWave([requests[1]!]),
                  (pending): void => {
                    assert.equal(typeof pending(), "boolean");
                    assert.throws(
                      (): void => { executor.fitRegions(input); },
                      /already in use/u,
                    );
                    throw new Error("face preparation failed");
                  },
                );
              },
              /face preparation failed/u,
            );
          const samples = executor.withBakeContext(context, (sampleWave) =>
            sampleWave(requests),
          );
          return { fields, samples };
        });
      } finally {
        await pool.close();
      }
    };

    const baseline = await runWithWorkers(0);
    for (const workerCount of [1, 2, 4]) {
      const actual = await runWithWorkers(workerCount);
      assert.deepEqual(actual.fields, baseline.fields);
      assert.equal(actual.samples.length, baseline.samples.length);
      for (let i: number = 0; i < baseline.samples.length; ++i) {
        assert.deepEqual(
          Array.from(actual.samples[i]!.vertices),
          Array.from(baseline.samples[i]!.vertices),
        );
        assert.equal(
          actual.samples[i]!.shifts.length,
          baseline.samples[i]!.shifts.length,
        );
        for (let k: number = 0; k < baseline.samples[i]!.shifts.length; ++k)
          assert.equal(
            actual.samples[i]!.shifts[k],
            baseline.samples[i]!.shifts[k],
          );
      }
    }
  });

  for (const [workerCount, profiled] of [[0, false], [0, true], [1, true], [2, true], [4, false]] as const) {
    test(`cancellation retains failed bake cleanup with ${workerCount} workers and profiling ${profiled}`, async (): Promise<void> => {
      const workerScript: string = await buildWorkerScript();
      const context: IHumanSkinContactBakeContext = {
        positions: [0, 0, 0],
        normals: [0, 1, 0],
        indices: null,
        skin: {
          joints: ["hips"],
          boneIndices: new Uint16Array(4),
          weights: new Float32Array([1, 0, 0, 0]),
          method: "linear",
        },
        regions: [],
        carriers: [],
        vertexRegions: new Int8Array(1),
        clearance: 0.001,
        skeleton: { id: "cancellation", bones: [] },
        restBones: [],
        jointAxes: {},
        restFrames: {},
        jobs: [],
      };
      const cancel: AbortController = new AbortController();
      const reason: Error = new Error("cancelled facial targets");
      cancel.abort(reason);
      function interrupt(): never {
        throw cancel.signal.reason;
      }
      const profile: IHumanSkinContactWorkerPoolProfile = {
        ...createHumanSkinContactWorkerPoolProfile(),
        joins: [],
      };
      const pool: IHumanSkinContactWorkerPool =
        await createHumanSkinContactWorkerPool({
          workerCount,
          workerScript,
          eval: true,
          ...(profiled ? { profile } : {}),
          createFallbackDispatch: createSyntheticDispatch,
        });
      try {
        pool.runContact((executor: IHumanSkinContactExecutor): void => {
          const rejected: IHumanSkinContactBakeContext = { ...context, clearance: -3 };
          assert.throws(
            (): void => executor.withBakeContext(context, interrupt),
            (error: unknown): boolean => error === reason,
          );
          assert.throws(
            (): void => executor.withBakeContext(rejected, (): void => {}),
            /bake cleanup rejected/u,
          );
          assert.throws(
            (): void => executor.withBakeContext(rejected, interrupt),
            (error: unknown): boolean => {
              assert.ok(error instanceof AggregateError);
              assert.equal(error.errors.length, 2);
              assert.equal(error.errors[0], reason);
              assert.match(String(error.errors[1]), /bake cleanup rejected/u);
              return true;
            },
          );
          assert.throws(
            (): void => executor.withBakeContext({ ...context, clearance: -5 }, interrupt),
            /partial init/u,
          );
          assert.throws(
            (): void => executor.withBakeContext({ ...context, clearance: -4 }, interrupt),
            (error: unknown): boolean => {
              assert.ok(error instanceof AggregateError);
              assert.equal(error.errors[0], reason);
              assert.match(String(error.errors[1]), /partial cleanup/u);
              return true;
            },
          );
          const retry: IHumanSkinContactSampleResult[] = executor.withBakeContext(
            context,
            (sample: ISyntheticSampleWave): IHumanSkinContactSampleResult[] => {
              assert.throws(
                (): void => executor.withBakeContext(context, interrupt),
                /already active/u,
              );
              return sample([{ jobIndex: 0, angle: 0 }]);
            },
          );
          assert.equal(retry[0]!.shifts[0], 1);
          if (profiled) {
            assert.equal(profile.initBake.calls, 6);
            assert.equal(profile.clearBake.calls, 6);
            assert.equal(profile.retryClearBake.calls, 3);
            const resets: IHumanSkinContactWorkerJoin[] = profile.joins!.filter((join: IHumanSkinContactWorkerJoin): boolean => join.type === "retryClear");
            assert.equal(resets.length, workerCount === 0 ? 0 : 3);
            assert.equal(
              profile.retryClearBake.waitMs,
              resets.reduce((sum: number, join: IHumanSkinContactWorkerJoin): number => sum + (join.endMs - join.startMs), 0),
            );
          }
        });
      } finally {
        await pool.close();
      }
    });
  }

  for (const missing of [0, 1])
    test(`a detached group needs lane zero with lane ${missing} offline`, async (): Promise<void> => {
      // The healthy lane announces twice. Neither message certifies the other
      // lane. It then signals this thread, so each startup deadline below
      // starts after its bundle evaluation and expires only for the offline lane.
      const script: string = await buildWorkerScript();
      const channel: string = `automovie-contact-lane-${randomUUID()}`;
      const announcements: BroadcastChannel = new BroadcastChannel(channel);
      try {
        const healthy: Promise<unknown> = new Promise<unknown>(
          (resolve: (lane: unknown) => void): void => {
            announcements.onmessage = (
              event: Parameters<BroadcastChannel["onmessage"]>[0],
            ): void => resolve(event.data);
          },
        );
        const pool: IHumanSkinContactWorkerPool = await createHumanSkinContactWorkerPool({
          workerCount: 2,
          workerScript: [
            'const threads = require("node:worker_threads");',
            `if (threads.workerData.workerId === ${missing}) {`,
            '  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);',
            '}',
            script,
            'threads.parentPort.postMessage({type: "ready"});',
            `new threads.BroadcastChannel(${JSON.stringify(channel)}).postMessage(threads.workerData.workerId);`,
          ].join("\n"),
          eval: true,
          deferSpawn: true,
          startupTimeoutMs: 2_000,
          timeoutMs: 2_000,
          createFallbackDispatch: createSyntheticDispatch,
        });
        try {
          pool.prepare!();
          assert.equal(await healthy, 1 - missing);
          let bodies: number = 0;
          const progress: Int32Array = new Int32Array(new SharedArrayBuffer(4));
          const execute = (): [number, unknown[]] => pool.runPieces!(
            [{ value: 7, progress }],
            (): number => ++bodies,
          );
          if (missing === 0) {
            assert.throws(execute, /did not become ready/u);
            assert.equal(bodies, 0);
          } else {
            assert.deepEqual(execute(), [1, [49]]);
            assert.throws(
              (): void => pool.runContact((): void => undefined),
              /did not become ready/u,
            );
          }
        } finally {
          await pool.close();
        }
      } finally {
        announcements.close();
      }
    });

  test("detached groups overlap body work and retain recipe order across uneven lanes", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const profile: IHumanSkinContactWorkerPoolProfile = {
      ...createHumanSkinContactWorkerPoolProfile(),
      joins: [],
    };
    const pool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        profile,
        workerScript,
        eval: true,
        deferSpawn: true,
        deferReady: true,
        createFallbackDispatch: createSyntheticDispatch,
      });
    try {
      const progress: Int32Array = new Int32Array(new SharedArrayBuffer(4));
      const tasks: ISyntheticPieceTask[] = [5, 3, 1, 7, 4].map((value: number): ISyntheticPieceTask => ({ value, progress }));
      let bodyEnd: number = 0;
      const [body, pieces] = pool.runPieces!(tasks, (): number => {
        assert.notEqual(Atomics.wait(progress, 0, 0, 30_000), "timed-out");
        bodyEnd = performance.now();
        return 11;
      });
      const piecesEnd: number = performance.now();
      assert.equal(body, 11);
      assert.deepEqual(pieces, [25, 9, 1, 49, 16]);
      assert.equal(Atomics.load(progress, 0), 5);
      assert.deepEqual(pool.runPieces!([], (): number => 13), [13, []]);
      const interrupt: Error = new Error("cancelled field preparation");
      pool.runContact((executor: IHumanSkinContactExecutor): void => {
        const input: IHumanSkinContactFitInput = {
          positions: [0, 0, 0],
          normals: [1, 0, 0],
          tasks: [{
            region: 0,
            vertices: new Int32Array([0]),
            segment: null,
            joined: [false, false],
            samples: 1,
          }],
        };
        assert.throws(
          (): (IAutoMovieImplicitRegion | null)[] => executor.fitRegions(input, (): never => { throw interrupt; }),
          (error: unknown): boolean => error === interrupt,
        );
        assert.equal(executor.fitRegions(input)[0]!.radius, 1);
      });
      const joins: IHumanSkinContactWorkerJoin[] = profile.joins!;
      assert.deepEqual(joins.map((join: IHumanSkinContactWorkerJoin): IHumanSkinContactWorkerJoin["type"] => join.type), [
        "ready", "pieces", "drain", "failedOverlap", "drain", "fit", "drain",
      ]);
      const [ready, piecesJoin, , failedJoin, , fitJoin] = joins;
      assert.equal(profile.readyWaitMs, ready!.endMs - ready!.startMs);
      assert.ok(ready!.endMs <= bodyEnd);
      for (let i: number = 1; i < joins.length; ++i)
        assert.ok(joins[i - 1]!.endMs <= joins[i]!.startMs);
      assert.ok(bodyEnd <= piecesJoin!.startMs && piecesJoin!.endMs <= piecesEnd);
      assert.ok(piecesEnd <= failedJoin!.startMs && failedJoin!.endMs <= fitJoin!.startMs);
      assert.ok(fitJoin!.endMs <= performance.now());
      assert.ok(joins.every((join: IHumanSkinContactWorkerJoin): boolean => join.startMs <= join.endMs));
      assert.equal(profile.pieceWaitMs, piecesJoin!.endMs - piecesJoin!.startMs);
      assert.equal(profile.failedOverlapWaitMs, failedJoin!.endMs - failedJoin!.startMs);
      assert.equal(profile.fitRegions.waitMs, fitJoin!.endMs - fitJoin!.startMs);
      while (joins.length < 8192) joins.push(fitJoin!);
      assert.equal(profile.truncated, false);
      assert.deepEqual(pool.runPieces!(tasks, (): number => 4), [4, pieces]);
      assert.equal(joins.length, 8192);
      assert.equal(profile.truncated, true);
      assert.equal(profile.joinsTruncated, true);
    } finally {
      await pool.close();
    }
  });

  function waitForTasks(progress: Int32Array, count: number): void {
    for (;;) {
      const done: number = Atomics.load(progress, 0);
      if (done >= count) return;
      assert.notEqual(Atomics.wait(progress, 0, done, 15_000), "timed-out");
    }
  }

  for (const workerCount of [1, 4]) {
    test(`drains cancelled pieces and protects active workers on ${workerCount} lanes`, async (): Promise<void> => {
      const profile: IHumanSkinContactWorkerPoolProfile = {
        ...createHumanSkinContactWorkerPoolProfile(),
        joins: [],
      };
      const pool: IHumanSkinContactWorkerPool = await createHumanSkinContactWorkerPool({
        workerCount,
        profile,
        workerScript: await buildWorkerScript(),
        eval: true,
        createFallbackDispatch: createSyntheticDispatch,
      });
      try {
        const progress: Int32Array = new Int32Array(new SharedArrayBuffer(4));
        const tasks: ISyntheticPieceTask[] = [2, 4, 3].map((value: number): ISyntheticPieceTask => ({ value, progress }));
        const cancellation: object = Object.freeze({ interrupted: true });
        const reasons: readonly unknown[] = [cancellation, "halt", undefined];
        for (const reason of reasons) {
          Atomics.store(progress, 0, 0);
          let caught: unknown = Symbol();
          try {
            pool.runPieces!(tasks, (): never => {
              waitForTasks(progress, tasks.length);
              throw reason;
            });
          } catch (error) {
            caught = error;
          }
          assert.equal(caught, reason);
          assert.equal(Atomics.load(progress, 0), tasks.length);
        }
        const controller: AbortController = new AbortController();
        controller.abort(cancellation);
        Atomics.store(progress, 0, 0);
        assert.throws(
          (): [never, unknown[]] => pool.runPieces!([{ value: -1, progress }], (): never => {
            waitForTasks(progress, 1);
            controller.signal.throwIfAborted();
            assert.fail("The signal should have interrupted body preparation.");
          }),
          (error: unknown): boolean => {
            assert.ok(error instanceof AggregateError);
            assert.equal(error.errors[0], cancellation);
            assert.match(String(error.errors[1]), /invalid piece/u);
            return true;
          },
        );
        assert.throws(
          (): [number, unknown[]] => pool.runPieces!(tasks, (): number => pool.runContact((): number => 0)),
          /already in use/u,
        );
        assert.deepEqual(pool.runPieces!(tasks, (): number => 17), [17, [4, 16, 9]]);
        assert.deepEqual(
          profile.joins!.map((join: IHumanSkinContactWorkerJoin): IHumanSkinContactWorkerJoin["type"] => join.type),
          Array.from({ length: 6 }, (): string[] => ["pieces", "drain"]).flat(),
        );
      } finally {
        await pool.close();
      }
    });
  }

  test("cancellation stops claims, drains siblings and retains a simultaneous crash", async (): Promise<void> => {
    const pool: IHumanSkinContactWorkerPool = await createHumanSkinContactWorkerPool({
      workerCount: 2,
      workerScript: await buildWorkerScript(),
      eval: true,
      createFallbackDispatch: createSyntheticDispatch,
    });
    const progress: Int32Array = new Int32Array(new SharedArrayBuffer(4));
    const reason: Error = new Error("cancelled while both workers were active");
    function cancel(): never {
      waitForTasks(progress, 2);
      throw reason;
    }
    try {
      const tasks: ISyntheticPieceTask[] = [-2, -2, 3, 4].map((value: number): ISyntheticPieceTask => ({ value, progress }));
      assert.throws(
        (): [never, unknown[]] => pool.runPieces!(tasks, cancel),
        (error: unknown): boolean => error === reason,
      );
      assert.equal(Atomics.load(progress, 0), 2);
      Atomics.store(progress, 0, 0);
      pool.runContact((executor: IHumanSkinContactExecutor): void => {
        const input: IHumanSkinContactFitInput = {
          positions: [0, 0, 0],
          normals: [1, 0, 0],
          tasks: [9997, 9997, 9996, 9996].map((samples: number): IHumanSkinContactFieldTask => ({
            region: 0, vertices: Int32Array.of(0), joined: [false, false],
            segment: null, samples,
          })),
        };
        assert.throws(
          (): (IAutoMovieImplicitRegion | null)[] => executor.fitRegions(input, cancel),
          (error: unknown): boolean => error === reason,
        );
        assert.equal(Atomics.load(progress, 0), 2);
        const retry: (IAutoMovieImplicitRegion | null)[] = executor.fitRegions({
          ...input, tasks: input.tasks.map((task: IHumanSkinContactFieldTask): IHumanSkinContactFieldTask => ({ ...task, samples: 1 })),
        });
        assert.deepEqual(retry.map((entry: IAutoMovieImplicitRegion | null): number | undefined => entry?.radius), [1, 1, 1, 1]);
      });
      Atomics.store(progress, 0, 0);
      assert.throws(
        (): [never, unknown[]] => pool.runPieces!([{ progress, value: -2 }, { progress, value: -3 }], cancel),
        (error: unknown): boolean => {
          assert.ok(error instanceof AggregateError);
          assert.equal(error.errors[0], reason);
          assert.match(String(error.errors[1]), /worker 1 .*code 2/u);
          return true;
        },
      );
      assert.throws((): number => pool.runContact((): number => 0), /unusable after prior failure/u);
    } finally {
      await pool.close();
    }
  });

  test("a static fit or angle slice completes at most its current job after cancellation", async (): Promise<void> => {
    const pool: IHumanSkinContactWorkerPool = await createHumanSkinContactWorkerPool({
      workerCount: 1,
      workerScript: await buildWorkerScript(),
      eval: true,
      createFallbackDispatch: createSyntheticDispatch,
    });
    const progress: Int32Array = new Int32Array(new SharedArrayBuffer(4));
    const interruption: Error = new Error("cancel static range");
    function cancel(): never {
      waitForTasks(progress, 1);
      throw interruption;
    }
    try {
      pool.runPieces!([{ value: 0, progress }], (): number => 0);
      Atomics.store(progress, 0, 0);
      pool.runContact((executor: IHumanSkinContactExecutor): void => {
        const input: IHumanSkinContactFitInput = {
          positions: [0, 0, 0],
          normals: [1, 0, 0],
          tasks: Array.from({ length: 64 }, (_: unknown, i: number): IHumanSkinContactFieldTask => ({
            region: 0, vertices: Int32Array.of(0), segment: null,
            joined: [false, false], samples: i === 0 ? 9997 : 9996,
          })),
        };
        assert.throws(
          (): (IAutoMovieImplicitRegion | null)[] => executor.fitRegions(input, cancel),
          (error: unknown): boolean => error === interruption,
        );
        assert.equal(Atomics.load(progress, 0), 1);
        Atomics.store(progress, 0, 0);
        const context: IHumanSkinContactBakeContext = {
          positions: [0, 0, 0], normals: [1, 0, 0], indices: null,
          skin: {
            joints: ["hips"], boneIndices: new Uint16Array(4),
            weights: new Float32Array([1, 0, 0, 0]), method: "linear",
          },
          regions: [], carriers: [], vertexRegions: new Int8Array(1),
          clearance: 0.001, skeleton: { id: "cancel", bones: [] },
          restBones: [], jointAxes: {}, restFrames: {}, jobs: [],
        };
        const requests: IHumanSkinContactSampleRequest[] = Array.from({ length: 64 }, (_: unknown, i: number): IHumanSkinContactSampleRequest => ({
          jobIndex: 0, angle: i === 0 ? 7996 : 7995,
        }));
        assert.throws(
          (): IHumanSkinContactSampleResult[] => executor.withBakeContext(context, (sample: ISyntheticSampleWave): IHumanSkinContactSampleResult[] => sample(requests), cancel),
          (error: unknown): boolean => error === interruption,
        );
        assert.equal(Atomics.load(progress, 0), 1);
        const retry: IHumanSkinContactSampleResult[] = executor.withBakeContext(
          context, (sample: ISyntheticSampleWave): IHumanSkinContactSampleResult[] => sample([{ jobIndex: 0, angle: 0 }]),
        );
        assert.equal(retry[0]!.shifts[0], 1);
      });
    } finally {
      await pool.close();
    }
  });

  for (const workerCount of [0, 1, 2]) {
    test(`rejects missing, extra and sparse contact results on ${workerCount} workers`, async (): Promise<void> => {
      const pool: IHumanSkinContactWorkerPool = await createHumanSkinContactWorkerPool({
        workerCount,
        workerScript: await buildWorkerScript(),
        eval: true,
        createFallbackDispatch: createSyntheticDispatch,
      });
      try {
        pool.runContact((executor: IHumanSkinContactExecutor): void => {
          function fit(samples: number, count: number = 1): (IAutoMovieImplicitRegion | null)[] {
            const task: IHumanSkinContactFieldTask = {
              region: 0, vertices: Int32Array.of(0), segment: null, joined: [false, false], samples,
            };
            return executor.fitRegions({
              positions: [0, 0, 0], normals: [1, 0, 0], tasks: Array(count).fill(task),
            });
          }
          for (const samples of [9995, 9994, 9993]) {
            assert.throws((): (IAutoMovieImplicitRegion | null)[] => fit(samples), /fit-regions/u);
            if (workerCount === 2)
              assert.throws((): (IAutoMovieImplicitRegion | null)[] => fit(samples, 4), /fit-regions/u);
          }
          assert.deepEqual(fit(9992), [null]);
          executor.withBakeContext({
            positions: [0, 0, 0], normals: [1, 0, 0], indices: null,
            skin: {
              joints: ["hips"], boneIndices: new Uint16Array(4),
              weights: new Float32Array([1, 0, 0, 0]), method: "linear",
            },
            regions: [], carriers: [], vertexRegions: new Int8Array(1),
            clearance: 0.001, skeleton: { id: "incomplete", bones: [] },
            restBones: [], jointAxes: {}, restFrames: {}, jobs: [],
          }, (sample: ISyntheticSampleWave): void => {
            for (const angle of [7999, 7998, 7997])
              assert.throws((): IHumanSkinContactSampleResult[] => sample([{ jobIndex: 0, angle }]), /sample-wave/u);
            assert.equal(sample([{ jobIndex: 0, angle: 0 }])[0]!.shifts[0], 1);
          });
        });
      } finally {
        await pool.close();
      }
    });
  }

  test("a worker error wakes Atomics.wait immediately and propagates cleanly", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const pool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript,
        eval: true,
        timeoutMs: 15_000,
        createFallbackDispatch: createSyntheticDispatch,
      });
    try {
      const context: IHumanSkinContactBakeContext = {
        positions: [0, 0, 0, 1, 0, 0],
        normals: [1, 0, 0, 1, 0, 0],
        indices: null,
        skin: {
          joints: ["hips"],
          boneIndices: new Uint16Array(8),
          weights: new Float32Array(8),
          method: "linear",
        },
        regions: [],
        carriers: [],
        vertexRegions: new Int8Array(2),
        clearance: 0.001,
        skeleton: { id: "err-test", bones: [] },
        restBones: [],
        jointAxes: {},
        restFrames: {},
        jobs: [],
      };
      assert.throws(
        (): void => {
          pool.runContact((executor) => {
            executor.withBakeContext(context, (sampleWave) =>
              sampleWave([
                { jobIndex: 0, angle: 0.2 },
                { jobIndex: 1, angle: -1 },
              ]),
            );
          });
        },
        /negative test angle rejected/u,
      );
    } finally {
      await pool.close();
    }
  });

  test("post-ready uncaught worker crash poisons the pool, rejects reuse and keeps close effective", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const pool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript,
        eval: true,
        timeoutMs: 15_000,
        createFallbackDispatch: createSyntheticDispatch,
      });
    const context: IHumanSkinContactBakeContext = {
      positions: [0, 0, 0, 1, 0, 0],
      normals: [1, 0, 0, 1, 0, 0],
      indices: null,
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(8),
        weights: new Float32Array(8),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(2),
      clearance: 0.001,
      skeleton: { id: "crash-after-ready", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };
    try {
      // Trigger a post-ready async uncaught exception inside one worker.
      pool.runContact((executor) => {
        executor.withBakeContext(context, (sampleWave) =>
          sampleWave([
            { jobIndex: 0, angle: 0.2 },
            { jobIndex: 1, angle: 9001 },
          ]),
        );
      });
      await new Promise<boolean>((resolve: (done: boolean) => void): void => {
        setTimeout((): void => resolve(true), 150);
      });
      // Pool must reject subsequent reuse with the preserved terminal failure.
      assert.throws(
        (): void => {
          pool.runContact((executor) => {
            executor.fitRegions({
              positions: context.positions,
              normals: context.normals!,
              tasks: [
                {
                  region: 0,
                  vertices: new Int32Array([0]),
                  segment: null,
                  joined: [false, false],
                  samples: 1,
                },
              ],
            });
          });
        },
        /unusable after prior failure.*(?:crashed|exited unexpectedly)/u,
      );
    } finally {
      await pool.close();
      await pool.close();
    }
  });

  test("waitBatch timeout poisons the pool so a late reply cannot satisfy a later runContact", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const pool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript,
        eval: true,
        // Only the delayed dispatch should expire, even on a busy runner.
        startupTimeoutMs: 15_000,
        timeoutMs: 120,
        createFallbackDispatch: createSyntheticDispatch,
      });
    const context: IHumanSkinContactBakeContext = {
      positions: [0, 0, 0, 1, 0, 0],
      normals: [1, 0, 0, 1, 0, 0],
      indices: null,
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(8),
        weights: new Float32Array(8),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(2),
      clearance: 0.001,
      skeleton: { id: "timeout-poison", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };
    try {
      assert.throws(
        (): void => {
          pool.runContact((executor) => {
            executor.withBakeContext(context, (sampleWave) =>
              sampleWave([
                { jobIndex: 0, angle: 0.2 },
                { jobIndex: 1, angle: 9002 },
              ]),
            );
          });
        },
        /timed out after 120 ms/u,
      );
      // Reuse after timeout must fail immediately rather than consuming any
      // late reply or reusing the timed-out control counter.
      assert.throws(
        (): void => {
          pool.runContact((executor) => {
            executor.withBakeContext(context, (sampleWave) =>
              sampleWave([{ jobIndex: 0, angle: 0.2 }]),
            );
          });
        },
        /unusable after prior failure.*timed out after 120 ms/u,
      );
    } finally {
      await pool.close();
      await pool.close();
    }
  });

  test("in-flight worker exit wakes Atomics.wait immediately, poisons the pool and refuses reuse", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const pool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript,
        eval: true,
        timeoutMs: 15_000,
        createFallbackDispatch: createSyntheticDispatch,
      });
    const context: IHumanSkinContactBakeContext = {
      positions: [0, 0, 0, 1, 0, 0],
      normals: [1, 0, 0, 1, 0, 0],
      indices: null,
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(8),
        weights: new Float32Array(8),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(2),
      clearance: 0.001,
      skeleton: { id: "in-flight-exit", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };
    try {
      assert.throws(
        (): void => {
          pool.runContact((executor) => {
            executor.withBakeContext(context, (sampleWave) =>
              sampleWave([
                { jobIndex: 0, angle: 9005 },
                { jobIndex: 1, angle: 9003 },
              ]),
            );
          });
        },
        /Contact worker 1 (?:crashed|exited unexpectedly).*code 2/u,
      );
      assert.throws(
        (): void => {
          pool.runContact((executor) => {
            executor.fitRegions({
              positions: context.positions,
              normals: context.normals!,
              tasks: [
                {
                  region: 0,
                  vertices: new Int32Array([0]),
                  segment: null,
                  joined: [false, false],
                  samples: 1,
                },
              ],
            });
          });
        },
        /unusable after prior failure/u,
      );
    } finally {
      await pool.close();
      await pool.close();
    }
  });

  test("in-flight async uncaught exception wakes Atomics.wait immediately while sibling is busy", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const pool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript,
        eval: true,
        timeoutMs: 15_000,
        createFallbackDispatch: createSyntheticDispatch,
      });
    const context: IHumanSkinContactBakeContext = {
      positions: [0, 0, 0, 1, 0, 0],
      normals: [1, 0, 0, 1, 0, 0],
      indices: null,
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(8),
        weights: new Float32Array(8),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(2),
      clearance: 0.001,
      skeleton: { id: "in-flight-async-crash", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };
    try {
      assert.throws(
        (): void => {
          pool.runContact((executor) => {
            executor.withBakeContext(context, (sampleWave) =>
              sampleWave([
                { jobIndex: 0, angle: 9005 },
                { jobIndex: 1, angle: 9004 },
              ]),
            );
          });
        },
        /Contact worker 1 crashed.*in-flight async worker crash/u,
      );
      assert.throws(
        (): void => {
          pool.runContact((executor) => {
            executor.withBakeContext(context, (sampleWave) =>
              sampleWave([{ jobIndex: 0, angle: 0.2 }]),
            );
          });
        },
        /unusable after prior failure/u,
      );
    } finally {
      await pool.close();
      await pool.close();
    }
  });

  test("in-flight silent worker exit without process exit hooks wakes Atomics.wait via the monitor", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const pool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript,
        eval: true,
        timeoutMs: 15_000,
        createFallbackDispatch: createSyntheticDispatch,
      });
    const context: IHumanSkinContactBakeContext = {
      positions: [0, 0, 0, 1, 0, 0],
      normals: [1, 0, 0, 1, 0, 0],
      indices: null,
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(8),
        weights: new Float32Array(8),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(2),
      clearance: 0.001,
      skeleton: { id: "in-flight-silent-exit", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };
    try {
      assert.throws(
        (): void => {
          pool.runContact((executor) => {
            executor.withBakeContext(context, (sampleWave) =>
              sampleWave([
                { jobIndex: 0, angle: 9005 },
                { jobIndex: 1, angle: 9006 },
              ]),
            );
          });
        },
        /Contact worker 1 crashed: exited unexpectedly with code 7/u,
      );
      assert.throws(
        (): void => {
          pool.runContact((executor) => {
            executor.withBakeContext(context, (sampleWave) =>
              sampleWave([{ jobIndex: 0, angle: 0.2 }]),
            );
          });
        },
        /unusable after prior failure/u,
      );
    } finally {
      await pool.close();
      await pool.close();
    }
  });

  test("releases shared geometry cache on runContact exit so in-place mutations never serve stale data", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const mib: number = 1024 * 1024;
    // Pure resource-limit table bounds (zero allocation).
    assert.equal(resolveContactWorkerResourceLimits(400 * mib, 2), undefined);
    assert.equal(resolveContactWorkerResourceLimits(1024 * mib, 0), undefined);
    assert.equal(resolveContactWorkerResourceLimits(2048 * mib, 4), undefined);
    assert.deepEqual(resolveContactWorkerResourceLimits(5500 * mib, 4), {
      maxOldGenerationSizeMb: 880,
    });
    assert.deepEqual(resolveContactWorkerResourceLimits(4096 * mib, 1), {
      maxOldGenerationSizeMb: 1638,
    });

    const createCountingArray = (
      backing: number[],
    ): { readonly view: ArrayLike<number>; reads: number } => {
      const state: { readonly view: ArrayLike<number>; reads: number } = {
        reads: 0,
        view: {
          get length(): number {
            return backing.length;
          },
          get 0(): number {
            ++state.reads;
            return backing[0]!;
          },
          get 1(): number {
            return backing[1]!;
          },
          get 2(): number {
            return backing[2]!;
          },
          get 3(): number {
            return backing[3]!;
          },
          get 4(): number {
            return backing[4]!;
          },
          get 5(): number {
            return backing[5]!;
          },
        } as ArrayLike<number>,
      };
      return state;
    };

    const tasks: IHumanSkinContactFieldTask[] = [
      {
        region: 0,
        vertices: new Int32Array([0]),
        segment: null,
        joined: [false, false],
        samples: 1,
      },
      {
        region: 1,
        vertices: new Int32Array([1]),
        segment: null,
        joined: [false, false],
        samples: 1,
      },
    ];
    const requests: IHumanSkinContactSampleRequest[] = [
      { jobIndex: 0, angle: 0.25 },
      { jobIndex: 1, angle: 0.5 },
    ];

    for (const workerCount of [0, 1, 2]) {
      const backingPositions: number[] = [0.1, 0.2, -0.1, 0.3, 0.4, -0.2];
      const backingNormals: number[] = [1, 0, 0, 0, 1, 0];
      const posCounter = createCountingArray(backingPositions);
      const normCounter = createCountingArray(backingNormals);
      const context: IHumanSkinContactBakeContext = {
        positions: posCounter.view,
        normals: normCounter.view,
        indices: null,
        skin: {
          joints: ["hips"],
          boneIndices: new Uint16Array(8),
          weights: new Float32Array(8),
          method: "linear",
        },
        regions: [],
        carriers: [],
        vertexRegions: new Int8Array(2),
        clearance: 0.001,
        skeleton: { id: "reuse-test", bones: [] },
        restBones: [],
        jointAxes: {},
        restFrames: {},
        jobs: [],
      };
      const pool: IHumanSkinContactWorkerPool =
        await createHumanSkinContactWorkerPool({
          workerCount,
          workerScript,
          eval: true,
          timeoutMs: 15_000,
          createFallbackDispatch: createSyntheticDispatch,
        });
      try {
        // Session 1: fitRegions + withBakeContext share one pack when workerCount >= 1.
        const first = pool.runContact((executor) => {
          const fields = executor.fitRegions({
            positions: posCounter.view,
            normals: normCounter.view,
            tasks,
          });
          const samples = executor.withBakeContext(context, (sampleWave) =>
            sampleWave(requests),
          );
          return { fields, samples };
        });
        assert.equal(
          first.fields[0]!.radius,
          AutoMovieCoreMath.pow(0.1 + 0.2 + 1, 1.35),
        );
        if (workerCount >= 1) {
          assert.equal(posCounter.reads, 1);
          assert.equal(normCounter.reads, 1);
        }

        // Mutate the same backing arrays in place between runContact sessions.
        backingPositions[0] = 0.75;
        backingPositions[1] = 0.5;
        backingNormals[0] = 0;
        backingNormals[1] = 1;

        // A throwing session must also clear the cached shared buffers in finally.
        assert.throws((): void => {
          pool.runContact((executor): void => {
            executor.fitRegions({
              positions: posCounter.view,
              normals: normCounter.view,
              tasks,
            });
            throw new Error("abort session");
          });
        }, /abort session/u);

        backingPositions[0] = 1.25;
        const second = pool.runContact((executor) => {
          const fields = executor.fitRegions({
            positions: posCounter.view,
            normals: normCounter.view,
            tasks,
          });
          const samples = executor.withBakeContext(context, (sampleWave) =>
            sampleWave(requests),
          );
          return { fields, samples };
        });
        const expectedRadius: number = AutoMovieCoreMath.pow(
          1.25 + 0.5 + 1,
          1.35,
        );
        const expectedMag: number = AutoMovieCoreMath.pow(
          0.25 + 1.25 + 0.5 + 1,
          1.65,
        );
        assert.equal(second.fields[0]!.radius, expectedRadius);
        assert.equal(second.samples[0]!.shifts[0], expectedMag);
        if (workerCount >= 1) {
          assert.equal(posCounter.reads, 3);
          assert.equal(normCounter.reads, 3);
        }
      } finally {
        await pool.close();
      }
    }
  });

  test("partial init-bake failure clears healthy sibling worker bake context", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const pool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript,
        eval: true,
        timeoutMs: 15_000,
        createFallbackDispatch: createSyntheticDispatch,
      });
    const context: IHumanSkinContactBakeContext = {
      positions: [0, 0, 0, 1, 0, 0],
      normals: [1, 0, 0, 1, 0, 0],
      indices: null,
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(8),
        weights: new Float32Array(8),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(2),
      clearance: -2,
      skeleton: { id: "partial-init-bake", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };
    try {
      assert.throws((): void => {
        pool.runContact((executor): void => {
          executor.withBakeContext(context, (sampleWave) =>
            sampleWave([{ jobIndex: 0, angle: 0.2 }]),
          );
        });
      }, /worker 1 init-bake rejected/u);
      // Confirm worker 0 ran clearBake during finally and the pool stays usable.
      const clearCounts = pool.runContact((executor) =>
        executor.fitRegions({
          positions: context.positions,
          normals: context.normals!,
          tasks: [
            {
              region: 0,
              vertices: new Int32Array([0]),
              segment: null,
              joined: [false, false],
              samples: 9998,
            },
            {
              region: 1,
              vertices: new Int32Array([1]),
              segment: null,
              joined: [false, false],
              samples: 9998,
            },
          ],
        }),
      );
      assert.equal(clearCounts[0]!.radius, 1);
      assert.equal(clearCounts[1]!.radius, 0);
    } finally {
      await pool.close();
    }
  });

  test("one joint initializes and clears only its home worker", async (): Promise<void> => {
    const pool: IHumanSkinContactWorkerPool = await createHumanSkinContactWorkerPool({
      workerCount: 2,
      workerScript: await buildWorkerScript(),
      eval: true,
      createFallbackDispatch: createSyntheticDispatch,
    });
    const context: IHumanSkinContactBakeContext = {
      positions: [0, 0, 0, 1, 0, 0],
      normals: [1, 0, 0, 1, 0, 0],
      indices: null,
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(8),
        weights: new Float32Array(8),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(2),
      clearance: -2,
      skeleton: { id: "partial-init-bake", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [{ joint: 0, bone: "hips", pairs: [], limit: 1 }],
    };
    try {
      pool.runContact((executor: IHumanSkinContactExecutor): void => {
        const samples: IHumanSkinContactSampleResult[] = executor.withBakeContext(
          context,
          (wave: ISyntheticSampleWave): IHumanSkinContactSampleResult[] =>
            wave([{ jobIndex: 0, angle: 0.2 }]),
        );
        assert.equal(samples.length, 1);
        const regions: (IAutoMovieImplicitRegion | null)[] = executor.fitRegions({
          positions: context.positions,
          normals: context.normals!,
          tasks: [0, 1].map((region: number): IHumanSkinContactFieldTask => ({
            region, segment: null, joined: [false, false],
            vertices: new Int32Array([region]), samples: 9998,
          })),
        });
        assert.equal(regions[0]!.radius, 1);
        assert.equal(regions[1]!.radius, 0);
      });
    } finally {
      await pool.close();
    }
  });

  test("clean shutdown writes no spurious fatal state, preserves closed error and propagates resourceLimits", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const pool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript,
        eval: true,
        timeoutMs: 15_000,
        resourceLimits: { maxOldGenerationSizeMb: 256 },
        createFallbackDispatch: createSyntheticDispatch,
      });
    try {
      const limits = pool.runContact((executor) =>
        executor.fitRegions({
          positions: [0, 0, 0, 1, 0, 0],
          normals: [1, 0, 0, 1, 0, 0],
          tasks: [
            {
              region: 0,
              vertices: new Int32Array([0]),
              segment: null,
              joined: [false, false],
              samples: 9999,
            },
            {
              region: 1,
              vertices: new Int32Array([1]),
              segment: null,
              joined: [false, false],
              samples: 9999,
            },
          ],
        }),
      );
      assert.equal(limits[0]!.radius, 256);
      assert.equal(limits[1]!.radius, 256);
    } finally {
      await pool.close();
      await pool.close();
    }
    assert.throws(
      (): void => {
        pool.runContact((): void => undefined);
      },
      (error: unknown): boolean =>
        error instanceof Error &&
        /Contact worker pool is already closed/u.test(error.message) &&
        !/unusable after prior failure/u.test(error.message),
    );
  });

  test("startup failure rejects cleanly and settles teardown without stalling", async (): Promise<void> => {
    await assert.rejects(
      createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript: 'throw new Error("worker boot failure");',
        eval: true,
        startupTimeoutMs: 5_000,
        createFallbackDispatch: createSyntheticDispatch,
      }),
      /worker boot failure/u,
    );
  });

  test("deferReady overlaps worker startup, preserves 0/1/2/4 bitwise identity, supports early close and reports startup failure", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const count: number = 13;
    const positions: number[] = [];
    const normals: number[] = [];
    for (let i: number = 0; i < count; ++i) {
      positions.push(0.02 * (i + 1), 0.015 * (i + 1), -0.01 * (i + 1));
      normals.push(0, 1, 0);
    }
    // Skew the dynamic fit queue and the joint-affine sample waves.
    const tasks: IHumanSkinContactFieldTask[] = Array.from(
      { length: count },
      (_: unknown, region: number): IHumanSkinContactFieldTask => ({
        region,
        vertices: new Int32Array([region]),
        segment: null,
        joined: [false, false],
        samples: region % 3 === 0 ? 150 : 24,
      }),
    );
    const requests: IHumanSkinContactSampleRequest[] = Array.from(
      { length: count },
      (_: unknown, i: number): IHumanSkinContactSampleRequest => ({
        jobIndex: i,
        angle: i % 4 === 0 ? 0 : 0.12 * (count - i),
      }),
    );
    const context: IHumanSkinContactBakeContext = {
      positions,
      normals,
      indices: [0, 1, 2],
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(count * 4),
        weights: new Float32Array(count * 4),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(count),
      clearance: 0.001,
      skeleton: { id: "defer-ready-test", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };

    const runDeferred = async (
      workerCount: number,
    ): Promise<{
      fields: (IAutoMovieImplicitRegion | null)[];
      samples: IHumanSkinContactSampleResult[];
    }> => {
      const pool: IHumanSkinContactWorkerPool =
        await createHumanSkinContactWorkerPool({
          workerCount,
          workerScript,
          eval: true,
          deferReady: true,
          startupTimeoutMs: 15_000,
          timeoutMs: 30_000,
          createFallbackDispatch: createSyntheticDispatch,
        });
      try {
        return pool.runContact((executor) => {
          const fields = executor.fitRegions({ positions, normals, tasks });
          const samples = executor.withBakeContext(context, (sampleWave) =>
            sampleWave(requests),
          );
          return { fields, samples };
        });
      } finally {
        await pool.close();
      }
    };

    const baseline = await runDeferred(0);
    for (const workerCount of [1, 2, 4]) {
      const actual = await runDeferred(workerCount);
      assert.deepEqual(actual.fields, baseline.fields);
      assert.equal(actual.samples.length, baseline.samples.length);
      for (let i: number = 0; i < baseline.samples.length; ++i) {
        assert.deepEqual(
          Array.from(actual.samples[i]!.vertices),
          Array.from(baseline.samples[i]!.vertices),
        );
        for (let k: number = 0; k < baseline.samples[i]!.shifts.length; ++k)
          assert.equal(
            actual.samples[i]!.shifts[k],
            baseline.samples[i]!.shifts[k],
          );
      }
    }

    // Closing a deferReady pool before runContact ever executes must settle cleanly.
    const earlyClosePool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript,
        eval: true,
        deferReady: true,
        startupTimeoutMs: 15_000,
        createFallbackDispatch: createSyntheticDispatch,
      });
    await earlyClosePool.close();
    assert.throws(
      (): void => {
        earlyClosePool.runContact((): void => undefined);
      },
      /Contact worker pool is already closed/u,
    );

    // A deferred startup failure must wake waitReady immediately on first runContact
    // and poison subsequent reuse, preserving both the first cause and refusal header
    // across multi-line Node worker evaluation stacks (CI 49462658785).
    const failingPool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript: 'throw new Error("deferred boot failure");',
        eval: true,
        deferReady: true,
        startupTimeoutMs: 10_000,
        createFallbackDispatch: createSyntheticDispatch,
      });
    try {
      let firstError: Error | undefined;
      try {
        failingPool.runContact((): void => undefined);
      } catch (error: unknown) {
        assert.ok(error instanceof Error);
        firstError = error;
      }
      assert.ok(
        firstError !== undefined,
        "expected deferred startup failure on first runContact",
      );
      assert.match(firstError.message, /deferred boot failure/u);

      let reuseError: Error | undefined;
      try {
        failingPool.runContact((): void => undefined);
      } catch (error: unknown) {
        assert.ok(error instanceof Error);
        reuseError = error;
      }
      assert.ok(
        reuseError !== undefined,
        "expected poisoned pool refusal on subsequent runContact",
      );
      assert.match(
        reuseError.message,
        /Contact worker pool is unusable after prior failure:/u,
      );
      assert.match(reuseError.message, /deferred boot failure/u);
      assert.equal(reuseError.message.includes(firstError.message), true);
    } finally {
      await failingPool.close();
    }
  });

  test("opt-in worker pool profile tracks phases, bounded distinctJobs truncation and 0/2 worker parity", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const vertexCount: number = 70;
    const positions: number[] = new Array<number>(vertexCount * 3);
    const normals: number[] = new Array<number>(vertexCount * 3);
    for (let i: number = 0; i < vertexCount; ++i) {
      positions[3 * i] = 0.01 * (i + 1);
      positions[3 * i + 1] = 0.02 * (i + 1);
      positions[3 * i + 2] = -0.005 * (i + 1);
      normals[3 * i] = 1;
      normals[3 * i + 1] = 0;
      normals[3 * i + 2] = 0;
    }
    const tasks: IHumanSkinContactFieldTask[] = Array.from(
      { length: 6 },
      (_: unknown, region: number): IHumanSkinContactFieldTask => ({
        region,
        vertices: new Int32Array([region]),
        segment: null,
        joined: [false, false],
        samples: region + 1,
      }),
    );
    const context: IHumanSkinContactBakeContext = {
      positions,
      normals,
      indices: new Int32Array([0, 1, 2]),
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(vertexCount * 4),
        weights: new Float32Array(vertexCount * 4),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(vertexCount),
      clearance: 0.001,
      skeleton: { id: "profile-test", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };
    // 70 distinct job indices exceed the 64-entry per-worker cap so at least one
    // worker sets `truncated = true` while keeping valid bounded JSON output.
    const requests: IHumanSkinContactSampleRequest[] = Array.from(
      { length: 70 },
      (_: unknown, i: number): IHumanSkinContactSampleRequest => ({
        jobIndex: i,
        angle: 0.02 * (i + 1),
      }),
    );

    const syncProfile: IHumanSkinContactWorkerPoolProfile =
      createHumanSkinContactWorkerPoolProfile();
    const syncPool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 0,
        workerScript,
        eval: true,
        profile: syncProfile,
        createFallbackDispatch: createSyntheticDispatch,
      });
    let syncSamples: IHumanSkinContactSampleResult[] = [];
    try {
      syncPool.runContact((exec: IHumanSkinContactExecutor): void => {
        exec.fitRegions({ positions, normals, tasks });
        exec.withBakeContext(
          context,
          (
            sampleWave: (
              req: readonly IHumanSkinContactSampleRequest[],
            ) => IHumanSkinContactSampleResult[],
          ): void => {
            syncSamples = sampleWave(requests);
          },
        );
      });
    } finally {
      await syncPool.close();
    }
    assert.equal(syncProfile.workerCount, 0);
    assert.equal(syncProfile.deferReady, false);
    assert.equal(syncProfile.fitRegions.calls, 1);
    assert.equal(syncProfile.fitRegions.items, 6);
    assert.equal(syncProfile.initBake.calls, 1);
    assert.equal(syncProfile.sampleWaves.calls, 1);
    assert.equal(syncProfile.sampleWaves.items, 70);
    assert.equal(syncProfile.sampleWaves.maxWaveRequests, 70);
    assert.equal(syncProfile.sampleWaves.minWaveRequests, 70);
    assert.equal(syncProfile.clearBake.calls, 1);
    assert.equal(syncProfile.perWorker.length, 0);

    const singleWorkerProfile: IHumanSkinContactWorkerPoolProfile =
      createHumanSkinContactWorkerPoolProfile();
    const singlePool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 1,
        workerScript,
        eval: true,
        deferReady: true,
        startupTimeoutMs: 15_000,
        timeoutMs: 15_000,
        profile: singleWorkerProfile,
        createFallbackDispatch: createSyntheticDispatch,
      });
    let singleSamples: IHumanSkinContactSampleResult[] = [];
    try {
      singlePool.runContact((exec: IHumanSkinContactExecutor): void => {
        exec.fitRegions({ positions, normals, tasks });
        exec.withBakeContext(
          context,
          (
            sampleWave: (
              req: readonly IHumanSkinContactSampleRequest[],
            ) => IHumanSkinContactSampleResult[],
          ): void => {
            singleSamples = sampleWave(requests);
          },
        );
      });
    } finally {
      await singlePool.close();
    }
    assert.equal(singleWorkerProfile.workerCount, 1);
    assert.equal(singleWorkerProfile.deferReady, true);
    assert.equal(singleWorkerProfile.perWorker.length, 1);
    assert.equal(singleWorkerProfile.perWorker[0]!.fitTasks, 6);
    assert.equal(singleWorkerProfile.perWorker[0]!.sampleRequests, 70);
    assert.equal(singleWorkerProfile.perWorker[0]!.distinctJobs.length, 64);
    assert.equal(singleWorkerProfile.perWorker[0]!.distinctJobsTruncated, true);
    assert.equal(singleWorkerProfile.truncated, true);
    assert.ok(singleWorkerProfile.perWorker[0]!.transferableBuffers > 0);
    assert.ok(
      singleWorkerProfile.fitRegions.waitMs +
        singleWorkerProfile.fitRegions.drainMs <=
        singleWorkerProfile.fitRegions.totalMs + 1e-6,
    );
    assert.ok(
      singleWorkerProfile.sampleWaves.waitMs +
        singleWorkerProfile.sampleWaves.drainMs <=
        singleWorkerProfile.sampleWaves.totalMs + 1e-6,
    );
    assert.equal(singleSamples.length, syncSamples.length);
    for (let i: number = 0; i < syncSamples.length; ++i)
      assert.deepEqual(singleSamples[i], syncSamples[i]);

    const encoded: string = JSON.stringify(singleWorkerProfile);
    assert.equal(
      (JSON.parse(encoded) as IHumanSkinContactWorkerPoolProfile).truncated,
      true,
    );

    // Multi-wave reuse across exact-64 boundary: duplicates do not falsely mark
    // truncation, the 65th distinct job marks that worker and the pool truncated,
    // repeated withBakeContext within one runContact session reuses cached
    // SharedArrayBuffer views, and task failure still updates totalMs >= waitMs.
    const multiProfile: IHumanSkinContactWorkerPoolProfile = {
      ...createHumanSkinContactWorkerPoolProfile(),
      joins: [],
    };
    const multiPool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 1,
        workerScript,
        eval: true,
        deferReady: true,
        startupTimeoutMs: 15_000,
        timeoutMs: 15_000,
        profile: multiProfile,
        createFallbackDispatch: createSyntheticDispatch,
      });
    try {
      const waveA: IHumanSkinContactSampleRequest[] = Array.from(
        { length: 32 },
        (_: unknown, i: number): IHumanSkinContactSampleRequest => ({
          jobIndex: i,
          angle: 0.05 * (i + 1),
        }),
      );
      const waveB: IHumanSkinContactSampleRequest[] = Array.from(
        { length: 32 },
        (_: unknown, i: number): IHumanSkinContactSampleRequest => ({
          jobIndex: 32 + i,
          angle: 0.05 * (i + 1),
        }),
      );
      const duplicateWave: IHumanSkinContactSampleRequest[] = [
        { jobIndex: 0, angle: 0.25 },
        { jobIndex: 63, angle: 0.35 },
      ];
      const overflowWave: IHumanSkinContactSampleRequest[] = [
        { jobIndex: 64, angle: 0.45 },
      ];
      const zeroByteWave: IHumanSkinContactSampleRequest[] = [
        { jobIndex: 0, angle: 8001 },
        { jobIndex: 1, angle: 8003 },
        { jobIndex: 2, angle: 8003 },
      ];
      multiPool.runContact((exec: IHumanSkinContactExecutor): void => {
        exec.withBakeContext(
          context,
          (
            sampleWave: (
              req: readonly IHumanSkinContactSampleRequest[],
            ) => IHumanSkinContactSampleResult[],
          ): void => {
            sampleWave(waveA);
            const beforeEmpty: number = multiProfile.joins!.length;
            assert.deepEqual(sampleWave([]), []);
            assert.equal(multiProfile.joins!.length, beforeEmpty);
            assert.equal(multiProfile.sampleWaves.calls, 2);
            sampleWave(waveB);
            sampleWave(duplicateWave);
            assert.equal(multiProfile.perWorker[0]!.distinctJobs.length, 64);
            assert.equal(
              multiProfile.perWorker[0]!.distinctJobsTruncated,
              false,
            );
            assert.equal(multiProfile.truncated, false);
            sampleWave(overflowWave);
            assert.equal(multiProfile.perWorker[0]!.distinctJobs.length, 64);
            assert.equal(
              multiProfile.perWorker[0]!.distinctJobsTruncated,
              true,
            );
            assert.equal(multiProfile.truncated, true);
            assert.equal(multiProfile.joinsTruncated, false);
            const beforeZeroByte: number =
              multiProfile.perWorker[0]!.transferableBuffers;
            sampleWave(zeroByteWave);
            assert.equal(
              multiProfile.perWorker[0]!.transferableBuffers,
              beforeZeroByte,
            );
            assert.throws((): void => {
              sampleWave([{ jobIndex: 0, angle: -1 }]);
            }, /negative test angle rejected/u);
          },
        );
        // Second withBakeContext in the same runContact session reuses cached
        // SharedArrayBuffer views for indices, vertexRegions, boneIndices, weights.
        exec.withBakeContext(
          context,
          (
            sampleWave: (
              req: readonly IHumanSkinContactSampleRequest[],
            ) => IHumanSkinContactSampleResult[],
          ): void => {
            const res: IHumanSkinContactSampleResult[] = sampleWave([
              { jobIndex: 0, angle: 0.1 },
            ]);
            assert.equal(res.length, 1);
          },
        );
      });
      assert.equal(multiProfile.initBake.calls, 2);
      assert.equal(multiProfile.clearBake.calls, 2);
      const joins: IHumanSkinContactWorkerJoin[] = multiProfile.joins!;
      const broadcasts: IHumanSkinContactWorkerJoin[] = joins.filter((join: IHumanSkinContactWorkerJoin): boolean => join.type === "broadcast");
      assert.equal(broadcasts.length, 4);
      assert.equal(
        multiProfile.initBake.waitMs,
        broadcasts[0]!.endMs - broadcasts[0]!.startMs +
          (broadcasts[2]!.endMs - broadcasts[2]!.startMs),
      );
      assert.equal(
        multiProfile.clearBake.waitMs,
        broadcasts[1]!.endMs - broadcasts[1]!.startMs +
          (broadcasts[3]!.endMs - broadcasts[3]!.startMs),
      );
      const samples: IHumanSkinContactWorkerJoin[] = joins.filter((join: IHumanSkinContactWorkerJoin): boolean => join.type === "sample");
      assert.equal(multiProfile.sampleWaves.calls, 8);
      assert.equal(samples.length, 7);
      assert.equal(
        multiProfile.sampleWaves.waitMs,
        samples.reduce((sum: number, join: IHumanSkinContactWorkerJoin): number => sum + (join.endMs - join.startMs), 0),
      );
      assert.equal(multiProfile.sampleWaves.minWaveRequests, 1);
      assert.equal(multiProfile.sampleWaves.maxWaveRequests, 32);
      assert.ok(
        multiProfile.sampleWaves.waitMs + multiProfile.sampleWaves.drainMs <=
          multiProfile.sampleWaves.totalMs + 1e-6,
      );
    } finally {
      await multiPool.close();
    }

    // Direct pool creation also clamps oversized workerCount to the 8-worker cap.
    const clampedProfile: IHumanSkinContactWorkerPoolProfile =
      createHumanSkinContactWorkerPoolProfile();
    const clampedPool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 16,
        workerScript,
        eval: true,
        deferReady: true,
        startupTimeoutMs: 15_000,
        profile: clampedProfile,
        createFallbackDispatch: createSyntheticDispatch,
      });
    try {
      assert.equal(clampedPool.workerCount, 8);
      assert.equal(clampedProfile.workerCount, 8);
      assert.equal(clampedProfile.perWorker.length, 8);
    } finally {
      await clampedPool.close();
    }
  });

  test("joint-affine waves recover exact serial results after rejection and cancellation", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const pool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 2,
        workerScript,
        eval: true,
        timeoutMs: 15_000,
        createFallbackDispatch: createSyntheticDispatch,
      });
    const context: IHumanSkinContactBakeContext = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.5, 0.5, 0.5, 0.2, 0.3, 0.4],
      normals: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0],
      indices: null,
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(24),
        weights: new Float32Array(24),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(6),
      clearance: 0.001,
      skeleton: { id: "affinity-recovery", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };
    try {
      assert.throws(
        (): void => {
          pool.runContact((executor): void => {
            executor.withBakeContext(context, (sampleWave) =>
              sampleWave([
                { jobIndex: 0, angle: 0.5 },
                { jobIndex: 1, angle: 0.4 },
                { jobIndex: 2, angle: 0.3 },
                { jobIndex: 3, angle: -1 },
                { jobIndex: 4, angle: 0.2 },
                { jobIndex: 5, angle: 0.1 },
              ]),
            );
          });
        },
        /negative test angle rejected/u,
      );
      // Cancel an in-flight wave on the second lane, then sample both lanes.
      const cancellation: Error = new Error("cancelled jaw preparation");
      const progress: Int32Array = new Int32Array(new SharedArrayBuffer(4));
      pool.runPieces!([{ value: 0, progress }, { value: 0, progress }], (): number => 0);
      Atomics.store(progress, 0, 0);
      assert.throws(
        (): IHumanSkinContactSampleResult[] => pool.runContact((executor: IHumanSkinContactExecutor): IHumanSkinContactSampleResult[] =>
          executor.withBakeContext(
            context,
            (sampleWave: ISyntheticSampleWave): IHumanSkinContactSampleResult[] => sampleWave([{ jobIndex: 1, angle: -2 }]),
            (): never => {
              waitForTasks(progress, 1);
              throw cancellation;
            },
          ),
        ),
        (error: unknown): boolean => {
          assert.ok(error instanceof AggregateError);
          assert.equal(error.errors.length, 2);
          assert.equal(error.errors[0], cancellation);
          assert.match(String(error.errors[1]), /negative test angle rejected/u);
          return true;
        },
      );
      const replay = (executor: IHumanSkinContactExecutor): IHumanSkinContactSampleResult[] =>
        executor.withBakeContext(context, (sampleWave: ISyntheticSampleWave): IHumanSkinContactSampleResult[] =>
          sampleWave([
            { jobIndex: 0, angle: 0.5 },
            { jobIndex: 1, angle: 0.4 },
            { jobIndex: 2, angle: 0.3 },
            { jobIndex: 3, angle: 0.2 },
            { jobIndex: 4, angle: 0.1 },
          ]),
        );
      const serial: IHumanSkinContactWorkerPool = await createHumanSkinContactWorkerPool({
        workerCount: 0,
        workerScript,
        createFallbackDispatch: createSyntheticDispatch,
      });
      try {
        assert.deepEqual(pool.runContact(replay), serial.runContact(replay));
      } finally {
        await serial.close();
      }
    } finally {
      await pool.close();
    }
  });

  test("multi-wave sample transfers preserve persistent empty singletons, subarray scratch, aliased and shared buffers across 0, 1, 2 and 4 workers", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const positions: number[] = [];
    const normals: number[] = [];
    for (let i: number = 0; i < 8; ++i) {
      positions.push(0.02 * (i + 1), -0.01 * (i + 1), 0.03 * (i + 1));
      normals.push(0, 1, 0);
    }
    const context: IHumanSkinContactBakeContext = {
      positions,
      normals,
      indices: [0, 1, 2],
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(32),
        weights: new Float32Array(32),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(8),
      clearance: 0.001,
      skeleton: { id: "transfer-safety-test", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };
    // Wave 0 and Wave 1 exercise queued dispatch (`count > workerCount`) with
    // repeated persistent empty singletons (matching prepareMeshContact's
    // reused `empty`), subarray scratch views, intra-wave aliased views,
    // SharedArrayBuffer views and fresh transferable results; Wave 2 exercises
    // direct `sample-wave` (`count <= workerCount`) with the same singleton.
    const waves: readonly (readonly IHumanSkinContactSampleRequest[])[] = [
      [
        { jobIndex: 0, angle: 8001 },
        { jobIndex: 1, angle: 0.5 },
        { jobIndex: 2, angle: 8001 },
        { jobIndex: 3, angle: 8002 },
        { jobIndex: 4, angle: 8003 },
        { jobIndex: 5, angle: 8003 },
        { jobIndex: 6, angle: 8004 },
        { jobIndex: 7, angle: 0.9 },
      ],
      [
        { jobIndex: 0, angle: 8001 },
        { jobIndex: 1, angle: 8002 },
        { jobIndex: 2, angle: 0.3 },
        { jobIndex: 3, angle: 8001 },
        { jobIndex: 4, angle: 8004 },
        { jobIndex: 5, angle: 0.7 },
      ],
      [
        { jobIndex: 0, angle: 8001 },
        { jobIndex: 1, angle: 8002 },
      ],
    ];

    const runWaves = async (
      workerCount: number,
    ): Promise<IHumanSkinContactSampleResult[][]> => {
      const pool: IHumanSkinContactWorkerPool =
        await createHumanSkinContactWorkerPool({
          workerCount,
          workerScript,
          eval: true,
          timeoutMs: 30_000,
          createFallbackDispatch: createSyntheticDispatch,
        });
      try {
        return pool.runContact((executor) =>
          executor.withBakeContext(context, (sampleWave) =>
            waves.map((wave) => sampleWave(wave)),
          ),
        );
      } finally {
        await pool.close();
      }
    };

    const baseline: IHumanSkinContactSampleResult[][] = await runWaves(0);
    for (const workerCount of [1, 2, 4]) {
      const actual: IHumanSkinContactSampleResult[][] =
        await runWaves(workerCount);
      assert.equal(actual.length, baseline.length);
      for (let w: number = 0; w < baseline.length; ++w) {
        assert.equal(actual[w]!.length, baseline[w]!.length);
        for (let i: number = 0; i < baseline[w]!.length; ++i) {
          assert.deepEqual(
            Array.from(actual[w]![i]!.vertices),
            Array.from(baseline[w]![i]!.vertices),
          );
          assert.deepEqual(
            Array.from(actual[w]![i]!.shifts),
            Array.from(baseline[w]![i]!.shifts),
          );
        }
      }
    }
  });

  test("joint-affine sampleWaves pins each joint to one home worker and deferSpawn skips workers until prepare or runContact", async (): Promise<void> => {
    const workerScript: string = await buildWorkerScript();
    const context: IHumanSkinContactBakeContext = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.5, 0.5, 0.5, 0.2, 0.3, 0.4],
      normals: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0],
      indices: null,
      skin: {
        joints: ["hips"],
        boneIndices: new Uint16Array(24),
        weights: new Float32Array(24),
        method: "linear",
      },
      regions: [],
      carriers: [],
      vertexRegions: new Int8Array(6),
      clearance: 0.001,
      skeleton: { id: "affine-test", bones: [] },
      restBones: [],
      jointAxes: {},
      restFrames: {},
      jobs: [],
    };

    // Closing a deferSpawn pool before prepare() or runContact() spawns zero workers.
    const unusedProfile: IHumanSkinContactWorkerPoolProfile =
      createHumanSkinContactWorkerPoolProfile();
    const unusedPool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 4,
        workerScript,
        eval: true,
        deferSpawn: true,
        startupTimeoutMs: 15_000,
        timeoutMs: 15_000,
        profile: unusedProfile,
        createFallbackDispatch: createSyntheticDispatch,
      });
    assert.equal(unusedProfile.spawnMs, 0);
    await unusedPool.close();
    assert.equal(unusedProfile.spawnMs, 0);

    // Joint-affine routing across 4 workers keeps every joint on its home worker
    // across full and partial waves, matching synchronous 0-worker output bitwise.
    const waves: readonly (readonly IHumanSkinContactSampleRequest[])[] = [
      [
        { jobIndex: 0, angle: 0.9 },
        { jobIndex: 1, angle: 0.8 },
        { jobIndex: 2, angle: 0.7 },
        { jobIndex: 3, angle: 0.6 },
        { jobIndex: 0, angle: 0.5 },
        { jobIndex: 1, angle: 0.4 },
        { jobIndex: 2, angle: 0.3 },
        { jobIndex: 3, angle: 0.2 },
      ],
      [
        { jobIndex: 1, angle: 0.45 },
        { jobIndex: 3, angle: 0.25 },
      ],
    ];
    const syncPool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 0,
        workerScript,
        eval: true,
        createFallbackDispatch: createSyntheticDispatch,
      });
    const expected: IHumanSkinContactSampleResult[][] = syncPool.runContact(
      (exec: IHumanSkinContactExecutor): IHumanSkinContactSampleResult[][] =>
        exec.withBakeContext(
          context,
          (
            sampleWave: (
              req: readonly IHumanSkinContactSampleRequest[],
            ) => IHumanSkinContactSampleResult[],
          ): IHumanSkinContactSampleResult[][] =>
            waves.map(
              (
                wave: readonly IHumanSkinContactSampleRequest[],
              ): IHumanSkinContactSampleResult[] => sampleWave(wave),
            ),
        ),
    );
    await syncPool.close();

    const affineProfile: IHumanSkinContactWorkerPoolProfile =
      createHumanSkinContactWorkerPoolProfile();
    const affinePool: IHumanSkinContactWorkerPool =
      await createHumanSkinContactWorkerPool({
        workerCount: 4,
        workerScript,
        eval: true,
        deferReady: true,
        deferSpawn: true,
        startupTimeoutMs: 15_000,
        timeoutMs: 15_000,
        profile: affineProfile,
        createFallbackDispatch: createSyntheticDispatch,
      });
    try {
      assert.equal(affineProfile.spawnMs, 0);
      affinePool.prepare?.();
      assert.ok(affineProfile.spawnMs >= 0);
      const actual: IHumanSkinContactSampleResult[][] = affinePool.runContact(
        (exec: IHumanSkinContactExecutor): IHumanSkinContactSampleResult[][] =>
          exec.withBakeContext(
            context,
            (
              sampleWave: (
                req: readonly IHumanSkinContactSampleRequest[],
              ) => IHumanSkinContactSampleResult[],
            ): IHumanSkinContactSampleResult[][] =>
              waves.map(
                (
                  wave: readonly IHumanSkinContactSampleRequest[],
                ): IHumanSkinContactSampleResult[] => sampleWave(wave),
              ),
          ),
      );
      assert.equal(actual.length, expected.length);
      for (let w: number = 0; w < expected.length; ++w) {
        assert.equal(actual[w]!.length, expected[w]!.length);
        for (let i: number = 0; i < expected[w]!.length; ++i) {
          assert.deepEqual(
            Array.from(actual[w]![i]!.vertices),
            Array.from(expected[w]![i]!.vertices),
          );
          assert.deepEqual(
            Array.from(actual[w]![i]!.shifts),
            Array.from(expected[w]![i]!.shifts),
          );
        }
      }
      assert.deepEqual(affineProfile.perWorker[0]!.distinctJobs, [0]);
      assert.deepEqual(affineProfile.perWorker[1]!.distinctJobs, [1]);
      assert.deepEqual(affineProfile.perWorker[2]!.distinctJobs, [2]);
      assert.deepEqual(affineProfile.perWorker[3]!.distinctJobs, [3]);
      assert.equal(affineProfile.perWorker[0]!.sampleRequests, 2);
      assert.equal(affineProfile.perWorker[1]!.sampleRequests, 3);
      assert.equal(affineProfile.perWorker[2]!.sampleRequests, 2);
      assert.equal(affineProfile.perWorker[3]!.sampleRequests, 3);
    } finally {
      await affinePool.close();
    }
  });
});
