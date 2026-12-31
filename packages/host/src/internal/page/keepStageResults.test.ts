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
