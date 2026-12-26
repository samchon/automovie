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

    for (const fields of [["asked"], ["corrections"], ["comfort"], ["asked", "corrections", "comfort"]] as const)
      test(`reports invalid ${fields.join(" and ")} entries before encoding`, (): void => {
        const report = { ...requested };
        for (const field of fields)
          Object.assign(report, { [field]: field === "asked" ? ["unknown", "corrections", "comfort"] : [null] });
        let reads: number = 0;
        Object.defineProperty(report, "probe", { enumerable: true, get(): number { return ++reads; } });
        const stored = AutoMovieCompilerMotionStoring.store({
          compilation: { ...SLIDING_COMPILATION, report },
          identity: "one",
        });
        assert.equal(stored.success, false);
        assert.equal(stored.value, null);
        assert.equal(reads, 0);
        assert.deepEqual(stored.errors.map((error) => error.segments), fields.map((field) => ["report", field, 0]));
        for (const [index, error] of stored.errors.entries()) {
          assert.equal(error.domain, "compiler");
          assert.equal(error.producer, "AutoMovieCompilerMotionStoring.store");
          assert.equal(error.severity, "error");
          assert.equal(error.kind, "damaged");
          assert.ok(AutoMovieCompiler.describe(error).includes(`$.report.${fields[index]}[0]`));
        }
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

    test("reports the correction time and the laid comfort field before writing", (): void => {
      const { motion, report } = createReportedCompilation();
      const comfort = report.comfort![0]!;
      const malformed = {
        ...report,
        corrections: [{ ...report.corrections![0]!, worst: "late" }],
        comfort: [{ ...comfort, laid: { ...comfort.played, change: null } }],
      };
      assert.deepEqual(refuse({ motion, report: malformed as unknown as IAutoMovieStagingCompilation["report"] }), [
        { kind: "damaged", path: "report.corrections.0.worst", value: "late" },
        { kind: "damaged", path: "report.comfort.0.laid.change", value: null },
      ]);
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

  test("nothing is written that could not be read", (): void => {
    const { motion, report } = SLIDING_COMPILATION;
    const bodies = motion.bodies.map((body) => ({ ...body, placements: body.placements.map((placement) => ({ ...placement, place: 99 })) }));
    assert.deepEqual(refuse({ motion: { ...motion, bodies }, report: { ...report, motion: "another" } }), [
      { kind: "damaged", path: "bodies.0.placements.0.place", value: 99 },
      { kind: "damaged", path: "report.motion", value: "another" },
    ]);
  });

  test("the length of a motion costs no bytes", (): void => {
    assert.equal(write(slidingUntil(1000)).length, write(slidingUntil(10)).length);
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

  test("refuses non-integer, negative or NaN maximumBytes and missing report or motion without throwing", (): void => {
    for (const badLimit of [Number.NaN, -1, 1.5, -Infinity]) {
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

    const noReport = AutoMovieCompilerMotionStoring.store({
      compilation: { motion: SLIDING_COMPILATION.motion } as unknown as IAutoMovieStagingCompilation,
      identity: "one",
    });
    assert.ok(!noReport.success);
    assert.equal(noReport.value, null);
    assert.equal(noReport.errors[0]?.kind, "damaged");
    assert.deepEqual(noReport.errors[0]?.segments, ["report"]);

    const noMotion = AutoMovieCompilerMotionStoring.store({
      compilation: { report: SLIDING_COMPILATION.report } as unknown as IAutoMovieStagingCompilation,
      identity: "one",
    });
    assert.ok(!noMotion.success);
    assert.equal(noMotion.value, null);
    assert.equal(noMotion.errors[0]?.kind, "damaged");
    assert.deepEqual(noMotion.errors[0]?.segments, ["motion"]);

    // Empty motion object (missing interval) must be refused cleanly without throwing.
    const emptyMotion = AutoMovieCompilerMotionStoring.store({
      compilation: {
        motion: {},
        report: SLIDING_COMPILATION.report,
      } as unknown as IAutoMovieStagingCompilation,
      identity: "one",
    });
    assert.ok(!emptyMotion.success);
    assert.equal(emptyMotion.value, null);
    assert.ok(
      emptyMotion.errors.some(
        (error) =>
          error.kind === "damaged" &&
          error.segments.join(".") === "motion.interval",
      ),
    );

    // Truncated report containing only matching motion and staging ids is refused on store.
    const truncatedReport = AutoMovieCompilerMotionStoring.store({
      compilation: {
        motion: SLIDING_COMPILATION.motion,
        report: {
          motion: SLIDING_COMPILATION.motion.digest,
          staging: SLIDING_COMPILATION.motion.staging,
        },
      } as unknown as IAutoMovieStagingCompilation,
      identity: "one",
    });
    assert.ok(!truncatedReport.success);
    assert.equal(truncatedReport.value, null);
    assert.ok(
      truncatedReport.errors.some(
        (error) => error.kind === "damaged" && error.segments.join(".") === "report.type",
      ),
    );
    assert.ok(
      truncatedReport.errors.some(
        (error) => error.kind === "damaged" && error.segments.join(".") === "report.statements",
      ),
    );

    // Unknown outcome tag is refused cleanly at the offending segment.
    const unknownOutcome = AutoMovieCompilerMotionStoring.store({
      compilation: {
        motion: SLIDING_COMPILATION.motion,
        report: {
          ...SLIDING_COMPILATION.report,
          statements: [
            {
              statement: { path: ["step"], passes: [] },
              answers: [
                {
                  interval: { start: 0, end: 1 },
                  part: null,
                  outcome: { type: "mystery" },
                  worst: null,
                },
              ],
              unread: [],
              assumed: [],
              removed: null,
            },
          ],
        },
      } as unknown as IAutoMovieStagingCompilation,
      identity: "one",
    });
    assert.ok(!unknownOutcome.success);
    assert.equal(unknownOutcome.value, null);
    assert.ok(
      unknownOutcome.errors.some(
        (error) =>
          error.kind === "damaged" &&
          error.segments.join(".") === "report.statements.0.answers.0.outcome.type",
      ),
    );
  });
});
