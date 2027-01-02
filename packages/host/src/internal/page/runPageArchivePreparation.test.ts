import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import type * as Esbuild from "esbuild";
import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import fsPromises from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import type { IStandInChild } from "../test/process/IStandInChild";
import { createStandInChild } from "../test/process/createStandInChild";
import type { IPageArchiveOutcome } from "./IPageArchiveOutcome";
import type { IPageArchivePreparationProps } from "./IPageArchivePreparationProps";
import { measureArchiveInput } from "./measureArchiveInput";
import { runPageArchivePreparation } from "./runPageArchivePreparation";
import { runResolvedArchive } from "./runResolvedArchive";

const IDENTITY: string = `sha256:${"a".repeat(64)}`;

/** The production's folder, with an empty folder that the archive is staged in. */
let root: string;
let output: string;
/** What the started child does. No process starts: the test plays it. */
let play: (child: IStandInChild) => void;
let children: IStandInChild[];
/** The program, its arguments, its pipes and its script's text, of each start. */
let started: { program: string; args: readonly string[]; stdio: readonly string[]; script: string }[];

beforeEach((): void => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-prepare-"));
  output = path.join(root, "staging", "staged-archive");
  children = [];
  started = [];
  vi.spyOn(childProcess, "spawn").mockImplementation(((
    program: string,
    args: readonly string[],
    { stdio }: { readonly stdio: readonly string[] },
  ): IStandInChild => {
    started.push({ program, args, stdio, script: fs.readFileSync(args.at(-1)!, "utf8") });
    const child: IStandInChild = createStandInChild(stdio);
    children.push(child);
    play(child);
    return child;
  }) as never);
  syncBuiltinESMExports();
});

afterEach((): void => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
  fs.rmSync(root, { recursive: true, force: true });
});

/** An esbuild that answers with a written script, and keeps what it was asked. */
function builder(
  asked: Esbuild.BuildOptions[] = [],
): typeof Esbuild {
  return {
    build: async (options: Esbuild.BuildOptions): Promise<object> => {
      asked.push(options);
      return { outputFiles: [{ text: "child();" }] };
    },
  } as unknown as typeof Esbuild;
}

function prepare(
  props: Partial<IPageArchivePreparationProps> = {},
): Promise<IPageArchiveOutcome> {
  return runPageArchivePreparation({
    root,
    entry: "prepare.ts",
    spec: null,
    output,
    esbuild: builder(),
    timeoutMs: 60_000,
    stderr: (): void => {},
    ...props,
  });
}

/** End the child after its input, with what it reports. */
function ending(code: number, lines: readonly string[]): (child: IStandInChild) => void {
  return (child: IStandInChild): void => {
    child.stdin!.on("finish", (): void => {
      child.stdout!.write(lines.join("\n"));
      child.exit(code);
    });
  };
}

const report = (value: unknown): string => `automovie.archive.prepare ${JSON.stringify(value)}`;

describe("runPageArchivePreparation", (): void => {
  test("charges UTF-8 pipe transfers and releases the queued input and report on failure", async () => {
    const trial = AutoMovieCompiler.createJobTrial({ traversed: 1 });
    let sent = 0;
    let received = 0;
    play = (child) => {
      child.stdin!.on("finish", () => {
        const bytes = Buffer.concat(child.input);
        sent = bytes.length;
        const { limits } = JSON.parse(bytes.toString()) as { limits: IAutoMovieCompilerJobRequest.ILimits };
        const worker = AutoMovieCompiler.createJobTrial(limits);
        const message = report({ failure: "échec", usage: worker.usage() });
        received = Buffer.byteLength(message);
        child.stdout!.write(message.slice(0, 8));
        child.stdout!.write(message.slice(8));
        child.exit(1);
      });
    };
    const failure = await prepare({ trial, spec: "東京" });
    assert.ok(!failure.success && failure.type === "run");
    assert.match(failure.message, /échec/u);
    const usage = trial.usage();
    assert.equal(usage.exceeded, "traversed");
    assert.equal(usage.spent.traversed, sent + received);
    assert.ok(usage.peak.live >= Math.max(sent, received));
    assert.equal(usage.incomplete, false);
    assert.equal(usage.live, 0);
  });

  test("cancellation after a report preserves observed work but invalidates the trial", async () => {
    const trial = AutoMovieCompiler.createJobTrial();
    const controller = new AbortController();
    play = (child) => {
      child.on("killed", (signal: string) => child.exit(null, signal));
      child.stdin!.on("finish", () => {
        const { limits } = JSON.parse(Buffer.concat(child.input).toString()) as {
          readonly limits: IAutoMovieCompilerJobRequest.ILimits;
        };
        const worker = AutoMovieCompiler.createJobTrial(limits);
        worker.debit("attempts", 3);
        child.stdout!.write(report({ identity: IDENTITY, bytes: 4, usage: worker.usage() }));
        controller.abort();
      });
    };
    assert.deepEqual(await prepare({ trial, signal: controller.signal }), {
      success: false, type: "run", message: "preparation aborted",
    });
    assert.deepEqual(children[0]!.kills, ["SIGKILL"]);
    assert.equal(trial.usage().incomplete, true);
    assert.equal(trial.usage().spent.attempts, 3);
    assert.equal(trial.usage().live, 0);
  });

  test("charges a failed child's final report and refuses to certify missing usage", async () => {
    const trial = AutoMovieCompiler.createJobTrial({ dependencies: 2 });
    trial.debit("dependencies");
    play = (child) => {
      child.stdin!.on("finish", () => {
        const { limits } = JSON.parse(Buffer.concat(child.input).toString()) as {
          readonly limits: IAutoMovieCompilerJobRequest.ILimits;
        };
        assert.equal(limits.dependencies, 1);
        assert.equal(limits.operations, trial.usage().limits.operations - 1);
        const worker = AutoMovieCompiler.createJobTrial(limits);
        worker.debit("dependencies", 2);
        worker.sample("rss", 101);
        child.stdout!.write(report({ failure: "child refused", usage: worker.usage() }));
        child.exit(1);
      });
    };
    const failed = await prepare({ trial });
    assert.ok(!failed.success);
    assert.equal(trial.usage().spent.dependencies, 3);
    assert.equal(trial.usage().exceeded, "dependencies");
    assert.equal(trial.usage().peak.rss, 101);
    assert.equal(trial.usage().incomplete, false);

    const missing = AutoMovieCompiler.createJobTrial();
    play = ending(0, [report({ identity: IDENTITY, bytes: 4 })]);
    assert.deepEqual(await prepare({ trial: missing }), { success: true, identity: IDENTITY, bytes: 4 });
    assert.equal(missing.usage().incomplete, true);
  });

  test("shares stage storage and reports retained bytes for ordinary and resolved programs", async () => {
    const folder = path.join(root, "stages");
    const kept: number[] = [];
    const stages = { folder, wrote: (bytes: number): void => void kept.push(bytes) };
    const inputs: string[] = [];
    const wholes: (string | undefined)[] = [];
    const archive = Buffer.alloc(48, 7);
    fs.mkdirSync(path.dirname(output));
    play = (child) => {
      child.stdin!.on("finish", () => {
        const request = JSON.parse(Buffer.concat(child.input).toString());
        inputs.push(request.stages);
        wholes.push(request.whole);
        fs.writeFileSync(request.output, archive);
        child.stdout!.write(report({ identity: IDENTITY, bytes: archive.length, kept: 7 }) + "\n");
        child.exit(0);
      });
    };
    const result = await prepare({ stages, script: "child();" });
    assert.ok(result.success);
    const resolved = await runResolvedArchive(
      { success: true, root, script: "child();", esbuild: builder() },
      "paint", { identity: IDENTITY }, { stages, output, timeoutMs: 60_000 },
    );
    assert.deepEqual(resolved, { identity: IDENTITY, bytes: new Uint8Array(archive) });
    assert.deepEqual(inputs, [folder, folder]);
    assert.deepEqual(kept, [7, 7]);
    // The resolved entry lists no stage, so its whole script keys them. SHA-256 of "child();".
    assert.deepEqual(wholes, [undefined, createHash("sha256").update("child();").digest("hex")]);
  });

  test("hands the entry's bundle and the input to a child, and answers with its last report", async (): Promise<void> => {
    const asked: Esbuild.BuildOptions[] = [];
    const forwarded: string[] = [];
    const wrote: number[] = [];
    play = (child: IStandInChild): void => {
      child.stderr.write("stage one\n");
      ending(0, [
        "noise of the entry",
        report({ identity: IDENTITY, bytes: 1 }),
        report({ identity: IDENTITY, bytes: 48, kept: 9 }),
        "",
      ])(child);
    };
    assert.deepEqual(
      await prepare({
        esbuild: builder(asked),
        entry: "src/prepare.ts",
        spec: { subject: "\u2028 hero" },
        stages: { folder: path.join(root, "stages"), wrote: (bytes: number): void => void wrote.push(bytes) },
        stderr: (chunk: string): void => {
          forwarded.push(chunk);
        },
      }),
      { success: true, identity: IDENTITY, bytes: 48 },
    );
    assert.deepEqual(wrote, [9]);
    assert.equal(forwarded.join(""), "stage one\n");
    // The entry is found from the production, and its bundle runs beside the archive.
    assert.equal(asked[0]!.absWorkingDir, root);
    assert.ok(asked[0]!.stdin!.contents.toString().includes(
      JSON.stringify(path.join(root, "src", "prepare.ts").replaceAll("\\", "/")),
    ));
    const [{ program, args, stdio, script }] = started as [(typeof started)[0]];
    assert.equal(program, process.execPath);
    assert.equal(path.dirname(args.at(-1)!), path.dirname(output));
    assert.ok(script.includes("child();"));
    assert.deepEqual(stdio, ["pipe", "pipe", "pipe"]);
    assert.deepEqual(JSON.parse(Buffer.concat(children[0]!.input).toString()), {
      spec: { subject: "\u2028 hero" }, output, stages: path.join(root, "stages"),
    });
    assert.deepEqual(fs.readdirSync(path.dirname(output)), [], "the bundle is removed");
  });

  test("gives the child the free memory as its heap, and none below 512 MiB", async (): Promise<void> => {
    play = ending(0, [report({ identity: IDENTITY, bytes: 0 })]);
    const free = vi.spyOn(process, "availableMemory");
    for (const [bytes, args] of [
      [3 * 2 ** 30 + 7, ["--max-old-space-size=3072"]],
      [2 ** 29, ["--max-old-space-size=512"]],
      [2 ** 29 - 1, []],
    ] as const) {
      free.mockReturnValue(bytes);
      await prepare();
      assert.deepEqual(started.at(-1)!.args.slice(0, -1), args);
    }
  });

  test("names the exit of a failed child, with the error that it reported", async (): Promise<void> => {
    for (const [lines, message] of [
      [[report({ failure: "in folded: no fold" })], "preparation exited with 1: in folded: no fold"],
      [["automovie.archive.prepare {\"fail"], "preparation exited with 1"],
      [[], "preparation exited with 1"],
    ] as const) {
      play = ending(1, lines);
      assert.deepEqual(await prepare(), { success: false, type: "run", stage: "exit", message });
    }
    play = (child: IStandInChild): void => child.exit(null, "SIGSEGV");
    assert.deepEqual(await prepare(), {
      success: false, type: "run", stage: "exit", message: "preparation exited with SIGSEGV",
    });
    assert.deepEqual(fs.readdirSync(path.dirname(output)), []);
  });

  test("tells what a child kept, also of a failed one, and any amount for one that ended without a word", async (): Promise<void> => {
    for (const [code, lines, expected] of [
      [0, [report({ identity: IDENTITY, bytes: 1 })], []],
      [1, [report({ failure: "in folded: no fold", kept: 5 })], [5]],
      [1, [report({ failure: "no fold" })], []],
      [1, [], [Infinity]],
    ] as const) {
      const wrote: number[] = [];
      play = ending(code, lines);
      await prepare({ stages: { folder: root, wrote: (bytes: number): void => void wrote.push(bytes) } });
      assert.deepEqual(wrote, expected);
    }
  });

  test("refuses a report without a digest or a size", async (): Promise<void> => {
    const refusals: readonly (readonly [string, string])[] = [
      ["nothing", "preparation reported no result"],
      ["automovie.archive.prepare {", "preparation report was not JSON"],
      [report([IDENTITY, 1]), "preparation report was not an object"],
      [report({ identity: `sha256:${"a".repeat(63)}`, bytes: 1 }), "preparation reported no content identity"],
      [report({ identity: IDENTITY, bytes: -1 }), "preparation reported no byte length"],
      [report({ identity: IDENTITY, bytes: 1.5 }), "preparation reported no byte length"],
    ];
    for (const [line, message] of refusals) {
      play = ending(0, [line]);
      assert.deepEqual(await prepare(), { success: false, type: "run", stage: "report", message });
    }
  });

  test("kills a child at the end of its budget and settles after its close", async (): Promise<void> => {
    const events: string[] = [];
    play = (child: IStandInChild): void => {
      child.on("killed", (signal: string): void => {
        events.push(signal);
        setImmediate((): void => {
          events.push("exit");
          child.exit(null, signal);
        });
      });
    };
    const outcome: IPageArchiveOutcome = await prepare({ timeoutMs: 1 });
    events.push("settled");
    assert.deepEqual(outcome, {
      success: false, type: "run", stage: "timeout", message: "preparation budget of 1 ms expired",
    });
    assert.deepEqual(events, ["SIGKILL", "exit", "settled"]);
    assert.deepEqual(fs.readdirSync(path.dirname(output)), []);
  });

  test("a shutdown kills the live child, and one before the start starts none", async (): Promise<void> => {
    const controller: AbortController = new AbortController();
    play = (child: IStandInChild): void => {
      child.stderr.write("started");
      child.on("killed", (signal: string): void => child.exit(null, signal));
    };
    const aborted: IPageArchiveOutcome = { success: false, type: "run", message: "preparation aborted" };
    assert.deepEqual(
      await prepare({ signal: controller.signal, stderr: (): void => controller.abort() }),
      aborted,
    );
    assert.deepEqual(children[0]!.kills, ["SIGKILL"]);
    assert.deepEqual(await prepare({ signal: controller.signal }), aborted);
    assert.equal(started.length, 1);
    assert.deepEqual(fs.readdirSync(path.dirname(output)), []);
  });

  test("a bundle that fails and a child that does not start are told apart", async (): Promise<void> => {
    const broken: typeof Esbuild = {
      build: async (): Promise<never> => {
        throw new Error('No matching export in "prepare.ts" for import "prepareArchive"');
      },
    } as unknown as typeof Esbuild;
    assert.deepEqual(await prepare({ esbuild: broken }), {
      success: false,
      type: "build",
      message: 'No matching export in "prepare.ts" for import "prepareArchive"',
    });
    assert.equal(started.length, 0);
    play = (child: IStandInChild): void => {
      setImmediate((): void => {
        child.emit("error", new Error("spawn EAGAIN"));
        child.exit(null);
      });
    };
    assert.deepEqual(await prepare(), {
      success: false, type: "run", stage: "spawn", message: "preparation process failed: spawn EAGAIN",
    });
  });

  test("forwards the finished stages of its own invocation alone", async (): Promise<void> => {
    const stages: string[] = [];
    play = (child: IStandInChild): void => {
      for (const message of [
        "text", null,
        { type: "log", invocation: output, stage: "cut" },
        { type: "stage", invocation: "another", stage: "cut" },
        { type: "stage", invocation: output, stage: "" },
        { type: "stage", invocation: output, stage: "sew" },
      ])
        setImmediate((): boolean => child.emit("message", message));
      ending(0, [report({ identity: IDENTITY, bytes: 0 })])(child);
    };
    await prepare({
      onStage: (stage: string): void => {
        stages.push(stage);
      },
    });
    assert.deepEqual(stages, ["sew"]);
    assert.deepEqual(started[0]!.stdio, ["pipe", "pipe", "pipe", "ipc"]);
  });

  test("runs a pre-written script file directly without writing or removing it", async (): Promise<void> => {
    play = ending(0, [report({ identity: IDENTITY, bytes: 0 })]);
    const scriptFile: string = path.join(root, "kept-prepare.cjs");
    fs.writeFileSync(scriptFile, "sharedChild();");
    const write = vi.spyOn(fsPromises, "writeFile");
    syncBuiltinESMExports();
    try {
      for (let i: number = 0; i < 2; ++i)
        assert.deepEqual(
          await prepare({ script: "unused();", scriptFile }),
          { success: true, identity: IDENTITY, bytes: 0 },
        );
      assert.equal(write.mock.calls.length, 0);
      assert.equal(fs.existsSync(scriptFile), true);
      assert.deepEqual(
        started.map((run) => [run.args.at(-1), run.script]),
        [
          [scriptFile, "sharedChild();"],
          [scriptFile, "sharedChild();"],
        ],
      );
      // Control: without scriptFile, a temporary bundle is still written and removed.
      assert.deepEqual(
        await prepare({ script: "oneShot();" }),
        { success: true, identity: IDENTITY, bytes: 0 },
      );
      assert.equal(write.mock.calls.length, 1);
      assert.deepEqual(fs.readdirSync(path.dirname(output)), []);
    } finally {
      write.mockRestore();
      syncBuiltinESMExports();
    }
  });
});

test.each(["bounded", "observe"] as const)("forwards %s mode and leaves pipe headroom until close", async (mode) => {
  const trial = AutoMovieCompiler.createJobTrial({ live: 200_000, traversed: 200_000 }, mode);
  let sent = 0;
  let received = 0;
  let wire: { mode: string; limits: IAutoMovieCompilerJobRequest.ILimits; spec: string } | undefined;
  play = (child) => {
    child.stdin!.on("finish", () => {
      const bytes = Buffer.concat(child.input);
      sent = bytes.length;
      const request = JSON.parse(bytes.toString());
      wire = request;
      const worker = AutoMovieCompiler.createJobTrial(request.limits, request.mode);
      const message = Buffer.from(report({ identity: IDENTITY, bytes: 42, usage: worker.usage(), note: "東京" }));
      received = message.length;
      const cut = message.indexOf("東京") + 1;
      child.stdout!.write(message.subarray(0, cut));
      child.stdout!.write(message.subarray(cut));
      child.exit(0);
    });
  };
  assert.deepEqual(await prepare({ trial, spec: "東京" }), { success: true, identity: IDENTITY, bytes: 42 });
  assert.equal(wire?.spec, "東京");
  assert.equal(wire?.mode, mode);
  assert.equal(wire?.limits.live, mode === "bounded" ? 100_000 : 200_000);
  assert.equal(wire?.limits.traversed, mode === "bounded" ? 100_000 : 200_000);
  const usage = trial.usage();
  assert.equal(usage.spent.traversed, sent + received);
  assert.ok(usage.peak.live >= sent + received);
  assert.deepEqual([usage.live, usage.reserved, usage.incomplete, usage.exceeded], [0, 0, false, null]);
});

test("bounded wire preflight matches JSON at the exact byte limit without invoking getters", async () => {
  const shared = ["東京", "🎞", "\ud800", "\udc00", "\u0000\t\n\f\r\b", "\\\""];
  const spec = { shared, again: shared, toJSON: "data", numbers: [0, -0, null, 1e-8, true, false] };
  const value = { spec, output, optional: undefined };
  const wire = JSON.stringify(value);
  const bytes = Buffer.byteLength(wire);
  assert.deepEqual(measureArchiveInput(value, bytes), { bytes, units: wire.length });
  assert.throws(() => measureArchiveInput(value, bytes - 1), /allowance/u);
  let calls = 0;
  const trial = AutoMovieCompiler.createJobTrial({}, "bounded");
  await assert.rejects(prepare({
    spec: { get unsafe() { ++calls; return "unexpected"; } }, trial,
  }), /plain JSON/u);
  assert.equal(calls, 0);
  assert.equal(started.length, 0);
  assert.deepEqual([trial.usage().live, trial.usage().reserved, trial.usage().incomplete], [0, 0, true]);
  play = ending(0, [report({ identity: IDENTITY, bytes: 42 })]);
  const next = AutoMovieCompiler.createJobTrial({}, "bounded");
  assert.deepEqual(await prepare({ spec, trial: next }), { success: true, identity: IDENTITY, bytes: 42 });
  assert.deepEqual(JSON.parse(Buffer.concat(children[0]!.input).toString()).spec, JSON.parse(wire).spec);
  assert.deepEqual([next.usage().live, next.usage().reserved, next.usage().incomplete], [0, 0, true]);
});

test("joined stdout and the parsed report stay charged through settlement even when releases throw", async () => {
  const trial = AutoMovieCompiler.createJobTrial();
  const failure = new Error("release failed");
  const second = new Error("second release failed");
  const released: number[] = [];
  const claims: number[] = [];
  const meter: IAutoMovieCompilerJobRequest.ITrial = {
    ...trial,
    reserve(bytes, kind) {
      const release = trial.reserve(bytes, kind);
      const index = claims.push(bytes);
      return () => {
        released.push(index);
        release();
        if (index === 1) throw failure;
        if (index === 3) throw second;
      };
    },
  };
  const line = report({ identity: IDENTITY, bytes: 42, note: "東京" });
  play = (child) => {
    child.stdin!.on("finish", () => {
      child.stdout!.write(line.slice(0, 7));
      child.stdout!.write(line.slice(7));
      child.exit(0);
    });
  };
  await assert.rejects(prepare({ trial: meter }), (error: unknown) => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.cause, failure);
    assert.deepEqual(error.errors, [failure, second]);
    return true;
  });
  const encoded = Buffer.concat(children[0]!.input);
  assert.deepEqual(claims, [
    encoded.length + 2 * encoded.toString().length, 14, 2 * (line.length - 7),
    2 * line.length, Buffer.byteLength(line.slice(line.indexOf(" ") + 1)),
  ]);
  assert.deepEqual(released, [1, 2, 3, 4, 5]);
  assert.equal(trial.usage().peak.live, claims.reduce((sum, size) => sum + size, 0));
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
});

test("a resolved archive refusal precedes removal failure after a short file", async () => {
  const failure = new Error("remove refused");
  play = (child) => {
    child.stdin!.on("finish", () => {
      fs.writeFileSync(output, Buffer.alloc(82));
      child.stdout!.write(report({ identity: IDENTITY, bytes: 83 }));
      child.exit(0);
    });
  };
  const remove = fsPromises.rm;
  let attempts = 0;
  vi.spyOn(fsPromises, "rm").mockImplementation(async (file, options) => {
    await remove(file, options);
    if (file === output) {
      ++attempts;
      throw failure;
    }
  });
  syncBuiltinESMExports();
  await assert.rejects(runResolvedArchive(
    { success: true, root, script: "child();", esbuild: builder() },
    "paint", { identity: IDENTITY }, { output, timeoutMs: 60_000 },
  ), (error: unknown) => {
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.cause, {
      stage: "report", message: "The size of the archive does not match the bounded report.",
    });
    assert.deepEqual(error.errors, [error.cause, failure]);
    return true;
  });
  assert.equal(attempts, 1);
  assert.deepEqual(fs.readdirSync(path.dirname(output)), []);
});

test("a resolved archive preserves read, close, remove and release failures in order", async () => {
  const trial = AutoMovieCompiler.createJobTrial();
  const errors = ["read", "close", "remove", "release"].map((name) => new Error(name));
  const meter: IAutoMovieCompilerJobRequest.ITrial = {
    ...trial,
    reserve(bytes, kind) {
      const release = trial.reserve(bytes, kind);
      return () => {
        release();
        if (bytes === 83) throw errors[3];
      };
    },
  };
  play = (child) => {
    child.stdin!.on("finish", () => {
      fs.writeFileSync(output, Buffer.alloc(83));
      child.stdout!.write(report({ identity: IDENTITY, bytes: 83 }));
      child.exit(0);
    });
  };
  const open = fsPromises.open;
  const remove = fsPromises.rm;
  vi.spyOn(fsPromises, "open").mockImplementation(async (...args) => {
    const file = await open(...args);
    if (args[0] === output) {
      const close = file.close.bind(file);
      vi.spyOn(file, "read").mockRejectedValue(errors[0]);
      vi.spyOn(file, "close").mockImplementation(async () => {
        await close();
        throw errors[1];
      });
    }
    return file;
  });
  vi.spyOn(fsPromises, "rm").mockImplementation(async (file, options) => {
    await remove(file, options);
    if (file === output) throw errors[2];
  });
  syncBuiltinESMExports();
  await assert.rejects(runResolvedArchive(
    { success: true, root, script: "child();", esbuild: builder() },
    "paint", { identity: IDENTITY }, { trial: meter, output, timeoutMs: 60_000 },
  ), (error: unknown) => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.cause, errors[0]);
    assert.deepEqual(error.errors, errors);
    return true;
  });
  assert.equal(fs.existsSync(output), false);
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
});

test("a pipe refusal and two cleanup failures preserve nested causes before spawn", async () => {
  const trial = AutoMovieCompiler.createJobTrial();
  const primary = new Error("input rejected");
  const drop = new Error("release rejected");
  const finish = new Error("settlement rejected");
  const events: string[] = [];
  const meter: IAutoMovieCompilerJobRequest.ITrial = {
    ...trial,
    beginChild() {
      const child = trial.beginChild();
      return { ...child, finish(value: unknown) {
        events.push("finish");
        child.finish(value);
        throw finish;
      } };
    },
    reserve(bytes, kind) {
      const release = trial.reserve(bytes, kind);
      return () => {
        events.push("release");
        release();
        throw drop;
      };
    },
    debit(resource, amount) {
      if (resource === "traversed") {
        events.push("debit");
        throw primary;
      }
      return trial.debit(resource, amount);
    },
  };
  await assert.rejects(prepare({ trial: meter }), (error: unknown) => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.errors.length, 2);
    assert.equal(error.errors[1], finish);
    assert.equal(error.cause, error.errors[0]);
    assert.ok(error.cause instanceof AggregateError);
    assert.equal(error.cause.cause, primary);
    assert.deepEqual(error.cause.errors, [primary, drop]);
    return true;
  });
  assert.deepEqual(events, ["debit", "release", "finish"]);
  assert.equal(started.length, 0);
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  assert.deepEqual(fs.readdirSync(path.dirname(output)), []);
});

test("bounded refusal before spawn and terminal throws settle the child once", async () => {
  const tiny = AutoMovieCompiler.createJobTrial({ live: 1 }, "bounded");
  await assert.rejects(prepare({ trial: tiny }), /allowance/u);
  assert.equal(started.length, 0);
  assert.equal(tiny.usage().live, 0);
  assert.equal(tiny.usage().incomplete, true);
  const trial = AutoMovieCompiler.createJobTrial();
  const failure = new Error("terminal accounting failed");
  let finishes = 0;
  const throwing = {
    ...trial,
    beginChild() {
      const child = trial.beginChild();
      return { ...child, finish(value: unknown) {
        ++finishes;
        child.finish(value);
        throw failure;
      } };
    },
  };
  play = ending(0, [report({ identity: IDENTITY, bytes: 42, usage: { spent: null } })]);
  await assert.rejects(prepare({ trial: throwing }), (error) => error === failure);
  assert.equal(finishes, 1);
  assert.equal(trial.usage().incomplete, true);
  assert.equal(trial.usage().live, 0);
  assert.equal(trial.usage().reserved, 0);
  assert.equal(started.length, 1);
});

test("a thrown stdout charge kills the child and releases its input", async () => {
  const trial = AutoMovieCompiler.createJobTrial();
  let traversals = 0;
  const meter: IAutoMovieCompilerJobRequest.ITrial = {
    ...trial,
    debit(resource, amount) {
      if (resource === "traversed" && ++traversals === 2) throw new Error("pipe refusal");
      return trial.debit(resource, amount);
    },
  };
  play = (child) => {
    child.on("killed", (signal: string) => child.exit(null, signal));
    child.stdin!.on("finish", () => { child.stdout!.write("broken"); });
  };
  const outcome = await prepare({ trial: meter });
  assert.ok(!outcome.success);
  assert.match(outcome.message, /pipe refusal/u);
  assert.deepEqual(children[0]!.kills, ["SIGKILL"]);
  assert.equal(trial.usage().live, 0);
  assert.equal(trial.usage().incomplete, true);
});
