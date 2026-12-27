import type { IAutoMovieStagingCompilation } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";

import { AutoMovieCompiler, AutoMovieCompilerMotionLoading, AutoMovieCompilerMotionStoring } from "../index";
import { SLIDING_COMPILATION } from "../internal/test/SLIDING_COMPILATION";
import { createCutCordCompilation } from "../internal/test/createCutCordCompilation";
import { createReportedCompilation } from "../internal/test/createReportedCompilation";
import { slidingUntil } from "../internal/test/slidingUntil";

describe("Storing a motion", (): void => {
  const write = (compilation: IAutoMovieStagingCompilation, identity: string = "one"): Uint8Array => {
    const stored = AutoMovieCompilerMotionStoring.store({ compilation, identity });
    assert.ok(stored.success);
    return stored.value;
  };
  const refuse = (compilation: IAutoMovieStagingCompilation, maximumBytes?: number) => {
    const stored = AutoMovieCompilerMotionStoring.store({ compilation, identity: "one", ...(maximumBytes === undefined ? {} : { maximumBytes }) });
    assert.ok(!stored.success);
    assert.equal(stored.value, null);
    return stored.errors.map((error) => ({ kind: error.kind, path: error.segments.join("."), value: error.value }));
  };
  /** A report that holds a function, which no byte can stand for. */
  const LIVE: IAutoMovieStagingCompilation = {
    ...SLIDING_COMPILATION,
    report: { ...SLIDING_COMPILATION.report, live: (): void => {} } as IAutoMovieStagingCompilation["report"],
  };

  test("equal motions give equal bytes, and another program gives others", (): void => {
    assert.deepEqual(write(SLIDING_COMPILATION), write(SLIDING_COMPILATION));
    assert.notDeepEqual(write(SLIDING_COMPILATION), write(SLIDING_COMPILATION, "two"));
  });

  describe("report archive grammar", (): void => {
    const requested: IAutoMovieStagingCompilation["report"] = {
      ...SLIDING_COMPILATION.report,
      asked: ["near", "corrections", "comfort"],
      corrections: [],
      comfort: [],
    };

    test("preserves the requested sections and their order through storage", (): void => {
      const compilation: IAutoMovieStagingCompilation = { ...SLIDING_COMPILATION, report: requested };
      const bytes: Uint8Array = write(compilation);
      assert.notDeepEqual(bytes, write(SLIDING_COMPILATION));
      const loaded = AutoMovieCompilerMotionLoading.load({ bytes, identity: "one" });
      assert.ok(loaded.success);
      assert.deepEqual(loaded.value, compilation);
      assert.deepEqual(write(loaded.value), bytes);
    });
  });

  describe("populated report archive", (): void => {
    test("keeps both root and coordinate corrections and an absent laid value", (): void => {
      const { motion, report } = createReportedCompilation();
      const correction = report.corrections![0]!;
      const root = { ...correction, coordinate: null, most: { value: 0.1, unit: "m" as const }, turn: 0 };
      const compilation: IAutoMovieStagingCompilation = {
        motion,
        report: {
          ...report,
          corrections: [root, ...report.corrections!],
          comfort: [{ ...report.comfort![0]!, laid: null }],
        },
      };
      const bytes: Uint8Array = write(compilation);
      const loaded = AutoMovieCompilerMotionLoading.load({ bytes, identity: "one" });
      assert.ok(loaded.success);
      assert.deepEqual(loaded.value, compilation);
      assert.deepEqual(write(loaded.value), bytes);
    });
  });

  test("each field of the header stands at its place", (): void => {
    const bytes: Uint8Array = write(SLIDING_COMPILATION);
    const digest = (begin: number, end: number): Uint8Array =>
      new Uint8Array(createHash("sha256").update(bytes.subarray(begin, end)).digest());
    assert.equal(String.fromCharCode(...bytes.subarray(0, 8)), "AMMOTION");
    assert.deepEqual(bytes.slice(40, 72), new Uint8Array(createHash("sha256").update("one", "utf8").digest()));
    assert.equal(new DataView(bytes.buffer, bytes.byteOffset).getFloat64(72, true), bytes.length - 144);
    assert.deepEqual(bytes.slice(80, 112), digest(144, bytes.length));
    assert.deepEqual(bytes.slice(112, 144), digest(0, 112));
  });

  test("the layout in the header names the form of the stored bytes", (): void => {
    // The form is written out by hand here. A byte tells the kind, a length and a whole number take
    // seven bits a byte, every word begins with its lowest byte, and the fields of a record stand by
    // their names. The lowest bit before a text says that its letters take two bytes each.
    type Bytes = readonly number[];
    const count = (value: number): Bytes =>
      value < 128 ? [value] : [value % 128 + 128, ...count(Math.floor(value / 128))];
    const word = (width: 1 | 2 | 4 | 8, value: number): Bytes =>
      Array.from({ length: width }, (_, i) => Math.floor(value / 256 ** i) % 256);
    const float = (value: number): Bytes => [...new Uint8Array(Float64Array.of(value).buffer)];
    const letters = (text: string): Bytes => {
      const codes: readonly number[] = text.split("").map((one) => one.charCodeAt(0));
      const wide: boolean = codes.some((code) => code > 255);
      return [...count(2 * text.length + Number(wide)), ...codes.flatMap((code) => word(wide ? 2 : 1, code))];
    };
    const [hole, absent, nothing, no, yes]: readonly Bytes[] = [[0], [1], [2], [3], [4]];
    const number = (value: number): Bytes =>
      Number.isInteger(value) && !Object.is(value, -0) ? [13, ...count(value)] : [5, ...float(value)];
    const string = (text: string): Bytes => [6, ...letters(text)];
    const list = (...items: readonly Bytes[]): Bytes => [7, ...count(items.length), ...items.flat()];
    const buffer = (name: string, one: Bytes, two: Bytes): Bytes => [8, ...letters(name), ...count(2), ...one, ...two];
    const record = (...fields: readonly (readonly [string, Bytes])[]): Bytes =>
      [10, ...count(fields.length), ...fields.flatMap(([name, value]) => [...letters(name), ...value])];
    const whole = (name: string, width: 1 | 2 | 4 | 8): Bytes => buffer(name, word(width, 1), word(width, 2));

    const layout: Bytes = record(
      ["absent", absent!],
      ["arrays", list(
        whole("Uint8Array", 1), whole("Uint8ClampedArray", 1), whole("Int8Array", 1),
        whole("Uint16Array", 2), whole("Int16Array", 2), whole("Uint32Array", 4), whole("Int32Array", 4),
        buffer("Float32Array", [0, 0, 0x80, 0x3f], [0, 0, 0, 0x40]), buffer("Float64Array", float(1), float(2)),
        whole("BigInt64Array", 8), whole("BigUint64Array", 8), whole("ArrayBuffer", 1), whole("DataView", 1),
      )],
      ["buffers", list(...([
        ["ArrayBuffer", 1], ["DataView", 1], ["Uint8Array", 1], ["Uint8ClampedArray", 1], ["Int8Array", 1],
        ["Uint16Array", 2], ["Int16Array", 2], ["Uint32Array", 4], ["Int32Array", 4],
        ["BigUint64Array", 8], ["BigInt64Array", 8], ["Float16Array", 2], ["Float32Array", 4], ["Float64Array", 8],
      ] as const).map(([name, width]) => record(["name", string(name)], ["width", number(width)])))],
      ["header", list(...([
        ["mark", 8], ["layout", 32], ["identity", 32], ["length", 8], ["payload", 32], ["header", 32],
      ] as const).map(([name, size]) => record(["name", string(name)], ["size", number(size)])))],
      ["hole", list(number(1), hole!, number(2))],
      ["kinds", record(...([
        ["bigint", 11], ["buffer", 8], ["digested", 12], ["false", 3], ["hole", 0], ["list", 7], ["map", 9],
        ["null", 2], ["number", 5], ["record", 10], ["string", 6], ["true", 4], ["undefined", 1],
        ["whole", 13],
      ] as const).map(([name, kind]) => [name, number(kind)] as const))],
      ["large", [11, ...letters("12")]],
      ["map", [9, ...count(2), ...string("a"), ...number(1), ...string("b"), ...number(2)]],
      ["nothing", nothing!],
      ["numbers", list(number(-0), number(1.5))],
      ["text", string("\ud800")],
      ["truths", list(yes!, no!)],
    );
    assert.deepEqual(
      write(SLIDING_COMPILATION).slice(8, 40), new Uint8Array(createHash("sha256").update(Uint8Array.from(layout)).digest()),
    );
  });

  test("the order of the fields does not count", (): void => {
    const turn = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(turn);
      if (value === null || typeof value !== "object" || ArrayBuffer.isView(value)) return value;
      return Object.fromEntries(Object.entries(value).reverse().map(([key, member]) => [key, turn(member)]));
    };
    assert.deepEqual(write(turn(SLIDING_COMPILATION) as IAutoMovieStagingCompilation), write(SLIDING_COMPILATION));
  });

  test("a limit is kept to the byte", (): void => {
    const size: number = write(SLIDING_COMPILATION).length;
    const exact = AutoMovieCompilerMotionStoring.store({ compilation: SLIDING_COMPILATION, identity: "one", maximumBytes: size });
    assert.ok(exact.success);
    assert.equal(exact.value.length, size);
    assert.deepEqual(refuse(SLIDING_COMPILATION, size - 1), [{ kind: "budget", path: "maximumBytes", value: size }]);
    assert.equal(refuse(SLIDING_COMPILATION, 0)[0]!.kind, "budget");
  });

  test("a limit that the arrays alone exceed is refused before anything is encoded", (): void => {
    // 2 and 12 numbers, 2 and 16 numbers of 8 bytes, and one number of 4 bytes.
    assert.deepEqual(refuse(LIVE, 200), [{ kind: "budget", path: "maximumBytes", value: 144 + 32 * 8 + 4 }]);
  });

  test("what is no plain value is refused", (): void => {
    assert.deepEqual(refuse(LIVE), [{ kind: "unsupported", path: "", value: null }]);
  });

  test("a report of another motion is refused before anything is read of it", (): void => {
    const { motion, report } = SLIDING_COMPILATION;
    let reads: number = 0;
    const other: IAutoMovieStagingCompilation["report"] = { ...report, motion: "another" };
    Object.defineProperty(other, "probe", { enumerable: true, get(): number { return ++reads; } });
    const stored = AutoMovieCompilerMotionStoring.store({ compilation: { motion, report: other }, identity: "one" });
    assert.ok(!stored.success);
    assert.equal(stored.value, null);
    assert.equal(reads, 0);
    const [error] = stored.errors;
    assert.deepEqual(
      [error!.domain, error!.producer, error!.severity, error!.kind, error!.value],
      ["compiler", "AutoMovieCompilerMotionStoring.store", "error", "damaged", "another"],
    );
    assert.ok(AutoMovieCompiler.describe(error!).includes("$.report.motion"));
  });

  test("the length of a motion costs no bytes", (): void => {
    // A whole number takes a byte for each seven bits, and any other one always the same.
    assert.equal(write(slidingUntil(1000.5)).length, write(slidingUntil(10.5)).length);
  });

  test("counts zero payload encodes on budget pre-rejection and preserves exact bytes for offset views and cut cords (Item 17)", (): void => {
    // Structural encode-read counter: `measureArrays` walks enumerable properties once,
    // while `Plain.encodePlainContent` reads them a second time.
    let probeReads: number = 0;
    const makeProbed = (value: unknown): IAutoMovieStagingCompilation => {
      const report = { ...SLIDING_COMPILATION.report };
      Object.defineProperty(report, "probe", {
        enumerable: true,
        configurable: true,
        get() {
          ++probeReads;
          return value;
        },
      });
      return { motion: SLIDING_COMPILATION.motion, report };
    };

    // Budget pre-rejection (`maximumBytes: 200`): only `measureArrays` runs (1 read), 0 payload encodes!
    probeReads = 0;
    const preRejected = refuse(makeProbed(() => {}), 200);
    assert.equal(preRejected[0]?.kind, "budget");
    assert.equal(probeReads, 1);

    // Post-encode budget rejection (`maximumBytes: exactSize - 1`): both `measureArrays` and `encodePlainContent` run (2 reads).
    const plainProbed = makeProbed(42);
    const fullSize: number = write(plainProbed).length;
    probeReads = 0;
    const postRejected = refuse(plainProbed, fullSize - 1);
    assert.deepEqual(postRejected, [{ kind: "budget", path: "maximumBytes", value: fullSize }]);
    assert.equal(probeReads, 2);

    // Unlimited plain value skips `measureArrays` and runs `encodePlainContent` once (1 read -> succeeds).
    probeReads = 0;
    assert.equal(write(plainProbed).length, fullSize);
    assert.equal(probeReads, 1);

    // Unlimited non-plain value enters `encodePlainContent` (not pre-rejected) and fails as `unsupported`.
    probeReads = 0;
    assert.deepEqual(refuse(makeProbed(() => {})), [{ kind: "unsupported", path: "", value: null }]);
    assert.ok(probeReads >= 1);

    // Exact store->load->store byte parity for offset views and cut cords.
    const cut: IAutoMovieStagingCompilation = createCutCordCompilation();
    const cutBytes: Uint8Array = write(cut);
    const slab = new Uint8Array(cutBytes.length + 17);
    slab.set(cutBytes, 9);
    const reloaded = AutoMovieCompilerMotionLoading.load({
      bytes: slab.subarray(9, 9 + cutBytes.length),
      identity: "one",
    });
    assert.ok(reloaded.success);
    assert.deepEqual(write(reloaded.value), cutBytes);
  });

  test("refuses non-integer or negative maximumBytes", (): void => {
    for (const badLimit of [-1, 1.5]) {
      const refused = AutoMovieCompilerMotionStoring.store({
        compilation: SLIDING_COMPILATION,
        identity: "one",
        maximumBytes: badLimit,
      });
      assert.ok(!refused.success);
      assert.equal(refused.value, null);
      assert.equal(refused.errors[0]?.kind, "range");
      assert.deepEqual(refused.errors[0]?.segments, ["maximumBytes"]);
    }
  });
});
