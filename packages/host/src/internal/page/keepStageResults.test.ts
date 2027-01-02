import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import type { IStageKeeper } from "./IStageKeeper";
import { keepStageResults } from "./keepStageResults";

describe("keepStageResults", (): void => {
  test("Remove subject dependent decisions from module loading and retained stages", () => {
    const { folder } = open();
    const runs: string[] = [];
    function prepare(subject: string, program: string, sample: number): number[] {
      const keep = keepStageResults({ folder, programs: { paint: program, assemble: "stable" } });
      return ["paint", "assemble", "constructor"].map((stage) =>
        keep(stage, (value: number) => {
          runs.push(subject + "/" + stage);
          return value + (stage === "paint" && program === "two" ? 1 : 0);
        }, stage === "paint" ? sample : 1),
      );
    }
    try {
      assert.deepEqual(prepare("store", "one", 3), [3, 1, 1]);
      assert.deepEqual(prepare("studio", "one", 3), [3, 1, 1]);
      assert.deepEqual(prepare("studio", "two", 3), [4, 1, 1]);
      assert.deepEqual(prepare("studio", "two", 4), [5, 1, 1]);
      assert.deepEqual(runs, [
        "store/paint", "store/assemble", "store/constructor",
        "studio/constructor", "studio/paint", "studio/constructor",
        "studio/paint", "studio/constructor",
      ]);
    } finally {
      fs.rmSync(path.dirname(folder), { recursive: true });
    }
  });

  test("the whole script stands for the program of each stage that none is listed for", () => {
    const { folder } = open();
    const runs: string[] = [];
    function prepare(whole: string | undefined): void {
      const keep = keepStageResults({
        folder,
        programs: { listed: "own" },
        ...(whole !== undefined && { whole }),
      });
      for (const stage of ["listed", "other"])
        keep(stage, (value: number) => {
          runs.push(`${whole}/${stage}`);
          return value;
        }, 1);
    }
    try {
      for (const whole of ["one", "one", "two", undefined, undefined])
        prepare(whole);
      // A listed stage follows its own program, and nothing keeps an unnamed one without a script.
      assert.deepEqual(runs, [
        "one/listed", "one/other", "two/other", "undefined/other", "undefined/other",
      ]);
    } finally {
      fs.rmSync(path.dirname(folder), { recursive: true });
    }
  });

  /** Run a stage under a program and count the runs that were its own. */
  function open(): {
    ask: (program: string | undefined, input: unknown, answer?: unknown) => unknown;
    runs: () => number;
    folder: string;
  } {
    const folder: string = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-stages-")), "kept");
    let runs: number = 0;
    return {
      folder,
      runs: (): number => runs,
      ask: (program, input, answer = "answer"): unknown =>
        keepStageResults({ folder, programs: program === undefined ? {} : { bend: program } })(
          "bend",
          (): unknown => {
            ++runs;
            return answer;
          },
          input,
        ),
    };
  }

  test("a valid stage moved to another address is refused once and repaired", () => {
    const { ask, runs, folder } = open();
    const warning = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    try {
      assert.equal(ask("one", 1, "A"), "A");
      const [first] = fs.readdirSync(folder);
      assert.equal(ask("one", 2, "B"), "B");
      const second = fs.readdirSync(folder).find((name) => name !== first)!;
      const original = fs.readFileSync(path.join(folder, first!));
      const expected = fs.readFileSync(path.join(folder, second));
      assert.equal(expected.length, original.length);
      assert.notDeepEqual(original, expected);
      fs.writeFileSync(path.join(folder, second), original);
      assert.equal(ask("one", 2, "B"), "B");
      assert.equal(ask("one", 2, "never"), "B");
      assert.equal(ask("one", 1, "never"), "A");
      assert.equal(runs(), 3);
      assert.equal(warning.mock.calls.length, 1);
      assert.match(String(warning.mock.calls[0]![0]), /bend.*damaged/u);
      assert.deepEqual(fs.readFileSync(path.join(folder, second)), expected);
    } finally {
      warning.mockRestore();
      fs.rmSync(path.dirname(folder), { recursive: true });
    }
  });

  test("a busy stage preserves its owner's ticket and clears both private paths", () => {
    const { folder, ask, runs } = open();
    try {
      assert.equal(ask("one", 1), "answer");
      const [name] = fs.readdirSync(folder);
      assert.ok(name);
      const file = path.join(folder, name);
      fs.unlinkSync(file);
      const lock = file + ".lock";
      fs.mkdirSync(lock);
      const ticket = "owner-" + process.pid + "-peer";
      fs.writeFileSync(path.join(lock, ticket), "peer");
      assert.equal(ask("one", 1, "busy"), "busy");
      assert.deepEqual(fs.readdirSync(folder), [name + ".lock"]);
      assert.equal(fs.readFileSync(path.join(lock, ticket), "utf8"), "peer");
      fs.rmSync(lock, { recursive: true });
      assert.equal(ask("one", 1, "published"), "published");
      assert.equal(ask("one", 1, "ignored"), "published");
      assert.equal(runs(), 3);
      assert.deepEqual(fs.readdirSync(folder), [name]);
    } finally {
      fs.rmSync(path.dirname(folder), { recursive: true });
    }
  });

  test("stage addressing owns the old and wider buffers and refuses before dispatch", () => {
    const { folder } = open();
    const input = new Uint8Array(8192);
    const trial = AutoMovieCompiler.createJobTrial({ live: 4095 }, "bounded");
    const keep = keepStageResults({ folder, trial: () => trial, programs: { fold: "stable" } });
    try {
      let calls = 0;
      assert.throws(() => keep("fold", () => ++calls, input));
      assert.deepEqual([calls, trial.usage().spent.reads, trial.usage().allocated], [0, 0, 0]);
      assert.equal(trial.usage().exceeded, "live");
      assert.equal(fs.existsSync(folder), false);
      for (const state of ["cold", "warm"]) {
        const meter = AutoMovieCompiler.createJobTrial({}, "bounded");
        const run = keepStageResults({ folder, trial: () => meter, programs: { fold: "stable" } });
        assert.equal(run("fold", () => ++calls, input), 1);
        const usage = meter.usage();
        assert.ok(usage.peak.live >= 4096 + input.byteLength);
        assert.equal(usage.spent.writes, state === "cold" ? 1 : 0);
        assert.deepEqual([calls, usage.live, usage.reserved, usage.exceeded], [1, 0, 0, null]);
      }
    } finally {
      fs.rmSync(path.dirname(folder), { recursive: true });
    }
  });

  test("stage serialization and replay enforce separate payload and file limits", () => {
    const { folder } = open();
    const answer = "a".repeat(8192);
    // The bounded envelope allows 16 header bytes, a tag, two 64-bit
    // fields and two bytes per code unit, even for a Latin-1 string.
    const envelope = 16 + 1 + 2 * 8 + 2 * answer.length;
    let calls = 0;
    function prepare(live: number) {
      const meter = AutoMovieCompiler.createJobTrial({ live }, "bounded");
      const keep = keepStageResults({ folder, programs: { fold: "stable" }, trial: () => meter });
      return {
        run: () => keep("fold", () => {
          ++calls;
          return answer;
        }, 1),
        usage: () => meter.usage(),
      };
    }
    try {
      const refused = prepare(envelope - 1);
      assert.throws(refused.run, /live.*stage serialization/u);
      const denied = refused.usage();
      assert.deepEqual([calls, denied.spent.writes, denied.live, denied.reserved], [1, 0, 0, 0]);
      assert.equal(fs.existsSync(folder), false);

      const cold = prepare(envelope);
      assert.equal(cold.run(), answer);
      const written = cold.usage();
      assert.deepEqual([calls, written.spent.writes, written.live, written.reserved], [2, 1, 0, 0]);
      const files = fs.readdirSync(folder);
      assert.equal(files.length, 1);
      const size = fs.statSync(path.join(folder, files[0]!)).size;
      assert.ok(size > 4096 && size < envelope);

      const short = prepare(size - 1);
      assert.throws(short.run, /live.*archive stage read/u);
      const missed = short.usage();
      assert.deepEqual([calls, missed.spent.verifications, missed.live, missed.reserved], [2, 0, 0, 0]);
      const warm = prepare(size);
      assert.equal(warm.run(), answer);
      const read = warm.usage();
      assert.deepEqual([calls, read.spent.verifications, read.spent.writes], [2, 1, 0]);
      assert.deepEqual([read.peak.live, read.live, read.reserved, read.exceeded], [size, 0, 0, null]);
    } finally {
      fs.rmSync(path.dirname(folder), { recursive: true });
    }
  });

  test("answers the same program and input once", (): void => {
    const { ask, runs, folder } = open();
    try {
      const answer = {
        places: new Float64Array([1, -0, 0.1]),
        names: new Map([["a", new Set([1])]]),
        rows: [[0.1, 2], [undefined, null]],
        error: undefined,
      };
      const input = { at: new Float32Array([1, 2]), owners: new Set(["a"]) };
      assert.equal(ask("one", input, answer), answer);
      assert.deepStrictEqual(ask("one", structuredClone(input), "another"), answer);
      assert.equal(runs(), 1);
      ask("two", input);
      ask("one", { ...input, owners: new Set(["b"]) });
      ask("one", { ...input, at: new Float32Array([1, 3]) });
      assert.equal(runs(), 4);
    } finally {
      fs.rmSync(path.dirname(folder), { recursive: true });
    }
  });

  test("writes a result without joining it to its digest, and tells the bytes that it wrote", (): void => {
    const { folder } = open();
    const concat = vi.spyOn(Buffer, "concat");
    try {
      const told: number[] = [];
      const keep: IStageKeeper = keepStageResults({
        folder, programs: { bend: "one" }, wrote: (bytes) => told.push(bytes),
      });
      const places: Float64Array = Float64Array.from({ length: 4096 }, (_, place) => place / 3);
      for (let time: number = 0; time < 2; ++time)
        assert.deepEqual(keep("bend", (): Float64Array => places, 1), places);
      assert.equal(concat.mock.calls.length, 0);
      const [name] = fs.readdirSync(folder);
      // The second answer came from the entry and wrote nothing.
      assert.deepEqual(told, [fs.statSync(path.join(folder, name!)).size]);
    } finally {
      concat.mockRestore();
      fs.rmSync(path.dirname(folder), { recursive: true });
    }
  });

  test("runs a stage without a program, and one whose entry is damaged", (): void => {
    const { ask, runs, folder } = open();
    try {
      ask(undefined, 1);
      ask(undefined, 1);
      assert.equal(runs(), 2);
      assert.equal(fs.existsSync(folder), false);
      ask("one", 1);
      const [name] = fs.readdirSync(folder);
      const bytes: Buffer = fs.readFileSync(path.join(folder, name!));
      for (const damaged of [bytes.subarray(0, -1), bytes.subarray(0, 5), Buffer.concat([bytes.subarray(0, -1), Buffer.from([bytes.at(-1)! ^ 1])])]) {
        const before: number = runs();
        fs.writeFileSync(path.join(folder, name!), damaged);
        assert.equal(ask("one", 1), "answer");
        assert.equal(runs(), before + 1);
        assert.equal(ask("one", 1), "answer");
        assert.equal(runs(), before + 1);
      }
      assert.deepEqual(fs.readdirSync(folder), [name]);
    } finally {
      fs.rmSync(path.dirname(folder), { recursive: true });
    }
  });
});
