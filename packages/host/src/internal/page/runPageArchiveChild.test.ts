import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import * as fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import os from "node:os";
import * as path from "node:path";
import { Readable } from "node:stream";
import workerThreads from "node:worker_threads";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import { runPageArchiveChild } from "./runPageArchiveChild";

type Entry = Parameters<typeof runPageArchiveChild>[0];
type Host = Parameters<Entry>[1];

let folder: string;
let output: string;
/** What the child writes to its standard output. */
let written: string;

beforeEach((): void => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-child-"));
  output = path.join(folder, "archive");
  written = "";
});

afterEach((): void => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
  fs.rmSync(folder, { recursive: true, force: true });
});

/** Run the child in this process, with its input and its output in memory. */
async function run(
  entry: Entry,
  input: object,
  options?: Parameters<typeof runPageArchiveChild>[2],
  observeChunks?: (chunks: Buffer[]) => void,
): Promise<void> {
  const bytes: Buffer = Buffer.from(JSON.stringify({ spec: null, output, ...input }));
  const chunks = [...bytes].map((byte: number): Buffer => Buffer.of(byte));
  observeChunks?.(chunks);
  vi.spyOn(process, "stdin", "get").mockReturnValue(
    // A pipe cuts its bytes anywhere, also inside a character.
    Readable.from(chunks) as never,
  );
  const write = vi.spyOn(process.stdout, "write").mockImplementation(((text: string): boolean => {
    written += text;
    return true;
  }) as never);
  try {
    await runPageArchiveChild(entry, "report:", options);
  } finally {
    write.mockRestore();
  }
}

describe("runPageArchiveChild", (): void => {
  test("reports the exact child input peak including shared chunk backings and UTF-16", async () => {
    const parent = AutoMovieCompiler.createJobTrial();
    const child = parent.beginChild();
    const spec = { text: "東京 🎞", nested: [1, true, null] };
    const request = { spec, limits: child.limits, mode: child.mode };
    const wire = JSON.stringify({ spec, output, limits: child.limits, mode: child.mode });
    const length = Buffer.byteLength(wire);
    let chunkBytes = 0;
    await run((input, host) => {
      assert.deepEqual(input, spec);
      const meter = host.beginTrial!(AutoMovieCompiler.createJobTrial);
      assert.equal(meter.usage().live, length);
      assert.equal(meter.usage().peak.live, chunkBytes + 2 * length + 2 * wire.length);
      return { identity: "test", archive: Uint8Array.of(1, 2, 3) };
    }, request, undefined, (chunks) => {
      for (const backing of new Set(chunks.map((chunk) => chunk.buffer))) chunkBytes += backing.byteLength;
    });
    const usage = JSON.parse(written.slice("report: ".length)).usage;
    assert.equal(usage.peak.live, chunkBytes + 2 * length + 2 * wire.length);
    assert.deepEqual([usage.live, usage.reserved, usage.spent.traversed], [0, 0, 2 * length + 3]);
    child.finish(usage);
    assert.equal(parent.usage().peak.live, usage.peak.live);
    assert.equal(parent.usage().incomplete, false);
  });

  test("an input checkpoint refusal releases every pipe hold before the spec", async () => {
    const trial = AutoMovieCompiler.createJobTrial();
    const refused = new Error("input refused");
    const dropped = new Error("text release failed");
    let holds = 0;
    const released: number[] = [];
    const work = run((_input, host) => {
      host.beginTrial!(() => ({
        ...trial,
        hold(buffer) {
          const release = trial.hold(buffer);
          const id = ++holds;
          return () => {
            released.push(id);
            release();
          };
        },
        reserve(bytes, kind) {
          const release = trial.reserve(bytes, kind);
          const id = ++holds;
          return () => {
            released.push(id);
            release();
            if (id === holds - 1) throw dropped;
          };
        },
        checkpoint() { throw refused; },
      }));
      assert.fail("the refused input reached the entry");
    }, { spec: "payload", limits: trial.usage().limits });
    await assert.rejects(work, (error: unknown) => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.cause, refused);
      assert.deepEqual(error.errors, [refused, dropped]);
      return true;
    });
    assert.ok(holds > 3);
    assert.deepEqual(released, Array.from({ length: holds }, (_, index) => index + 1));
    assert.equal(trial.usage().live, 0);
    assert.equal(fs.existsSync(output), false);
  });

  test("reports the original child error before sampling and release failures", async () => {
    const primary = new Error("entry refused");
    const sample = new Error("sample refused");
    const drop = new Error("spec release refused");
    const trial = AutoMovieCompiler.createJobTrial();
    let releases = 0;
    const work = run((_input, host) => {
      host.beginTrial!(() => ({
        ...trial,
        sample() { throw sample; },
        reserve(bytes, kind) {
          const release = trial.reserve(bytes, kind);
          return () => {
            release();
            if (++releases === 2) throw drop;
          };
        },
      }));
      throw primary;
    }, { spec: { value: "one" }, limits: trial.usage().limits });
    await assert.rejects(work, (error: unknown) => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.cause, primary);
      assert.equal(error.errors[0], primary);
      assert.equal(error.errors.length, 2);
      assert.ok(error.errors[1] instanceof AggregateError);
      assert.equal(error.errors[1].cause, sample);
      assert.deepEqual(error.errors[1].errors, [sample, drop]);
      return true;
    });
    assert.equal(releases, 2);
    assert.equal(trial.usage().live, 0);
    assert.equal(fs.existsSync(output), false);
  });

  test("accounts for divided work, cached stages and damaged entries in the same trial", async () => {
    const stages = path.join(folder, "charged");
    const stderr = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    let runs = 0;
    for (const state of ["cold", "warm", "damaged"] as const) {
      written = "";
      if (state === "damaged") fs.truncateSync(path.join(stages, fs.readdirSync(stages)[0]!), 3);
      const trial = AutoMovieCompiler.createJobTrial({ occurrences: 4 });
      const child = trial.beginChild();
      await run((_spec, host) => {
        const meter = host.beginTrial!(AutoMovieCompiler.createJobTrial);
        const before = meter.usage().spent.traversed;
        const items = host.divide!("twice", null)([1, 2]);
        assert.deepEqual(items, [2, 4]);
        const result = host.keep!("sum", () => {
          ++runs;
          return 6;
        }, items);
        const archive = Uint8Array.of(result);
        assert.equal(host.digest(archive).length, 32);
        assert.ok(meter.usage().spent.traversed > before + archive.length);
        assert.equal(meter.usage().live, 0);
        return { identity: "sum", archive };
      }, { limits: child.limits, stages }, {
        programs: { sum: "one" },
        divided: { twice: () => (item: number) => 2 * item },
      });
      child.finish(JSON.parse(written.slice("report: ".length)).usage);
      const { spent, live, exceeded, incomplete } = trial.usage();
      assert.equal(incomplete, false);
      assert.equal(exceeded, null);
      assert.equal(live, 0);
      assert.equal(spent.occurrences, 4);
      assert.equal(spent.reads, 1);
      assert.equal(spent.builds, state === "warm" ? 0 : 1);
      assert.equal(spent.verifications, state === "cold" ? 0 : 1);
      assert.equal(spent.fallbacks, state === "damaged" ? 1 : 0);
      assert.equal(spent.writes, state === "warm" ? 1 : 2);
      assert.deepEqual([...fs.readFileSync(output)], [6]);
    }
    assert.equal(runs, 2);
    assert.equal(stderr.mock.calls.length, 1);
  });

  test("returns balanced work and process peaks on success and refusal", async () => {
    for (const fails of [false, true]) {
      written = "";
      const parent = AutoMovieCompiler.createJobTrial({ dependencies: 2 });
      const child = parent.beginChild();
      const result = run((_spec, host) => {
        const trial = host.beginTrial!(AutoMovieCompiler.createJobTrial);
        const bytes = Buffer.byteLength(JSON.stringify({ spec: null, output, limits: child.limits }));
        assert.equal(host.beginTrial!(AutoMovieCompiler.createJobTrial), trial);
        assert.equal(trial.usage().spent.traversed, 2 * bytes);
        assert.ok(trial.usage().peak.live >= 2 * bytes);
        assert.equal(trial.usage().live, 0);
        trial.debit("dependencies", 2);
        if (fails) throw new Error("refused");
        return { identity: "i", archive: Uint8Array.of(1, 2, 3) };
      }, { limits: child.limits });
      if (fails) await assert.rejects(result, /refused/u);
      else await result;
      const report = JSON.parse(written.slice("report: ".length)) as { readonly usage: unknown };
      child.finish(report.usage);
      const usage = parent.usage();
      assert.equal(usage.incomplete, false);
      assert.equal(usage.spent.dependencies, 2);
      assert.equal(usage.spent.writes, fails ? 0 : 1);
      assert.ok(usage.peak.live > 0 && usage.peak.rss > 0);
      assert.equal(usage.live, 0);
    }
  });

  test("reports a damaged stage once and serves the repaired archive", async () => {
    const stages = path.join(folder, "stages");
    const stderr = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    let runs = 0;
    async function prepare(): Promise<void> {
      await run((_spec, { keep }) => ({
        identity: "i",
        archive: Uint8Array.of(keep!("fold", () => ++runs, null)),
      }), { stages }, { programs: { fold: "f" } });
    }
    await prepare();
    await prepare();
    assert.equal(stderr.mock.calls.length, 0);
    const file = path.join(stages, fs.readdirSync(stages)[0]!);
    fs.truncateSync(file, 3);
    await prepare();
    await prepare();
    assert.equal(runs, 2);
    assert.deepEqual([...fs.readFileSync(output)], [2]);
    assert.equal(stderr.mock.calls.length, 1);
    const line = String(stderr.mock.calls[0]![0]);
    assert.match(line, /fold.*damaged/u);
    assert.ok(line.includes(file));
  });

  test("reports a divided item failure once and stops before the next item", async () => {
    const calls: number[] = [];
    await assert.rejects(run((_spec, { divide }) => {
      divide!("fail", null)([1, 2, 3]);
      return { identity: "i", archive: Buffer.alloc(0) };
    }, {}, {
      divided: {
        fail: () => (item: number) => {
          calls.push(item);
          if (item === 2) throw new Error("bad item");
          return item;
        },
      },
    }), /bad item/u);
    assert.deepEqual(calls, [1, 2]);
    assert.equal(written, 'report: {"failure":"bad item"}\n');
    assert.equal(fs.existsSync(output), false);
  });

  test("writes the archive of the spec and reports its identity and size", async (): Promise<void> => {
    let digest: string = "";
    await run((spec: unknown, host: Host) => {
      digest = Buffer.from(host.digest(Buffer.from("abc"))).toString("hex");
      return { identity: `made of ${JSON.stringify(spec)}`, archive: Uint8Array.of(7, 0, 9) };
    }, { spec: { name: "\u03c0" } });
    assert.deepEqual([...fs.readFileSync(output)], [7, 0, 9]);
    assert.equal(written, 'report: {"identity":"made of {\\"name\\":\\"\u03c0\\"}","bytes":3}\n');
    // FIPS 180-4, SHA-256 of "abc".
    assert.equal(digest, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  test("reports a failure with the innermost stage that did not finish, and writes nothing", async (): Promise<void> => {
    const stages: string = path.join(folder, "stages");
    const failure: Error = new Error("no fold");
    await assert.rejects(
      run((_spec: unknown, { keep }: Host) => {
        keep!("cut", (): number => 1, null);
        return keep!("sew", (): never => keep!("fold", (): never => {
          throw failure;
        }, null), null);
      }, { stages }),
      failure,
    );
    // Without a digest of its program no stage is kept, so there are no bytes to tell.
    assert.equal(written, 'report: {"failure":"in fold: no fold"}\n');
    written = "";
    await assert.rejects(run(async (): Promise<never> => {
      throw failure;
    }, {}), failure);
    assert.equal(written, 'report: {"failure":"no fold"}\n');
    assert.equal(fs.existsSync(output), false);
    await assert.rejects(run(undefined as never, {}), /exports no function of that name/u);
  });

  test("runs a stage again only when its program or its input changed", async (): Promise<void> => {
    async function ran(size: number, bend: number, programs: Readonly<Record<string, string>>): Promise<string> {
      const names: string[] = [];
      await run((_spec: unknown, { keep }: Host) => {
        const stage = (name: string, calculate: (value: number) => number, value: number): number =>
          keep!(name, (kept: number): number => {
            names.push(name);
            return calculate(kept);
          }, value);
        const measured: number = stage("measured", (value: number): number => value + 1, size);
        const folded: number = stage("folded", (value: number): number => 2 * value, measured + bend);
        return { identity: "i", archive: Uint8Array.of(folded) };
      }, { stages: path.join(folder, "stages") }, { programs });
      return [...names, fs.readFileSync(output)[0]].join();
    }
    const programs: Record<string, string> = { measured: "m1", folded: "f1" };
    assert.equal(await ran(1, 0, programs), "measured,folded,4");
    assert.equal(await ran(1, 0, programs), "4");
    assert.equal(await ran(1, 1, programs), "folded,6");
    assert.equal(await ran(1, 1, { ...programs, folded: "f2" }), "folded,6");
    assert.equal(await ran(2, 0, programs), "measured,6");
    // A stage without a digest of its program is never kept.
    assert.equal(await ran(1, 0, { folded: "f1" }), "measured,4");
  });

  test("reports the bytes of the results that it kept, and none when it only read them", async (): Promise<void> => {
    const stages: string = path.join(folder, "stages");
    const told = async (fail: boolean): Promise<unknown> => {
      written = "";
      const ran: Promise<void> = run((_spec: unknown, { keep }: Host) => {
        keep!("cut", (value: number): number => value + 1, 1);
        if (fail) throw new Error("no fold");
        return { identity: "i", archive: Uint8Array.of(1) };
      }, { stages }, { programs: { cut: "c1" } });
      await (fail ? assert.rejects(ran, /no fold/u) : ran);
      return JSON.parse(written.slice("report: ".length)).kept;
    };
    const kept: unknown = await told(true);
    const sizes: number[] = fs.readdirSync(stages).map((name: string): number => fs.statSync(path.join(stages, name)).size);
    assert.equal(sizes.length, 1);
    assert.equal(kept, sizes[0]);
    assert.equal(await told(false), undefined);
  });

  test("offers no keeper without a folder, and tells a waiting parent of finished stages", async (): Promise<void> => {
    const sent: unknown[] = [];
    const { send }: { send?: unknown } = process;
    const offered: boolean[] = [];
    const entry: Entry = (_spec: unknown, host: Host) => {
      offered.push(host.keep !== undefined, host.divide !== undefined, host.onStage !== undefined);
      host.onStage?.("cut");
      return { identity: "i", archive: new Uint8Array(0) };
    };
    try {
      Object.assign(process, { send: (message: unknown): number => sent.push(message) });
      await run(entry, {});
      Object.assign(process, { send: undefined });
      await run(entry, {});
    } finally {
      Object.assign(process, { send });
    }
    assert.deepEqual(offered, [false, false, true, false, false, false]);
    assert.deepEqual(sent, [{ type: "stage", invocation: output, stage: "cut" }]);
  });

  test("Remove calculation thread startup and repeated work delivery", async (): Promise<void> => {
    const files: string[] = [];
    /** A thread that starts too late to take anything. */
    class LateThread extends EventEmitter {
      constructor(file: string) {
        super();
        files.push(file);
      }
      unref(): void {}
    }
    const { Worker } = workerThreads;
    const machine = vi.spyOn(os, "availableParallelism");
    try {
      Object.assign(workerThreads, { Worker: LateThread });
      for (const cores of [8, 16]) {
        machine.mockReturnValue(cores);
        syncBuiltinESMExports();
        files.length = 0;
        await run((_spec: unknown, { divide }: Host) => ({
          identity: "i",
          archive: Uint8Array.from(divide!("scale", 3)(Array.from({ length: cores }, (_, i) => i)) as number[]),
        }), {}, { divided: { scale: (factor: number) => (item: number): number => factor * item } });
        assert.deepEqual([...fs.readFileSync(output)], Array.from({ length: cores }, (_, i) => i * 3));
        assert.deepEqual(files, []);
      }
    } finally {
      Object.assign(workerThreads, { Worker });
    }
  });
});

test.each([0, 1])("bounded child permits exactly %i terminal writes and retains parsed input", async (operations) => {
  const parent = AutoMovieCompiler.createJobTrial({ operations }, "bounded");
  const child = parent.beginChild();
  const spec = { message: "東京" };
  let live = 0;
  const work = run((input, host) => {
    assert.deepEqual(input, spec);
    const trial = host.beginTrial!(AutoMovieCompiler.createJobTrial);
    live = trial.usage().live;
    return { identity: "archive", archive: Uint8Array.of(8, 9) };
  }, { spec, limits: child.limits, mode: child.mode });
  if (operations === 0) await assert.rejects(work);
  else await work;
  assert.ok(live >= Buffer.byteLength(JSON.stringify(spec)));
  assert.equal(fs.existsSync(output), operations === 1);
  if (operations) assert.deepEqual([...fs.readFileSync(output)], [8, 9]);
  child.finish(JSON.parse(written.slice("report: ".length)).usage);
  const usage = parent.usage();
  assert.equal(usage.exceeded, operations ? null : "operations");
  assert.deepEqual([usage.live, usage.reserved], [0, 0]);
});
