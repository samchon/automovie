import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGaitTable } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";
import { prepareTimingQuadrupedGaitArchetype } from "./prepareTimingQuadrupedGaitArchetype";

/**
 * A canter table with two rows at reference height 1 m. Its speeds, periods,
 * spreads and stances are dyadic, so every expected value below is exact.
 */
function source(
  scaling?: "absolute",
): AutoMovieArchetypeQuadrupedGait.ClockSource {
  return {
    archetype: "analytic gait",
    table: {
      limbs: AutoMovieArchetypeQuadrupedGait.LIMBS,
      order: ["canter"],
      reference: 1,
      hysteresis: 0,
      follow: { fore: 0, hind: 0 },
      ...(scaling === undefined ? {} : { scaling }),
      gaits: {
        canter: {
          rows: [
            { speed: 2, stride: 1, deviation: 1 / 4, stance: 1 / 2 },
            {
              speed: 6,
              stride: 3,
              deviation: 3 / 4,
              stance: 3 / 4,
              hindStance: 5 / 4,
            },
          ],
          phases: {
            leftFore: 0,
            rightFore: 1 / 4,
            leftHind: 1 / 2,
            rightHind: 3 / 4,
          },
          bob: 0,
          nod: { range: 0, timing: "lead" },
          fold: { fore: 0, hind: 0 },
          lift: { fore: 0, hind: 0 },
        },
      },
    },
  };
}

function prepared(
  ...args: Parameters<typeof prepareTimingQuadrupedGaitArchetype>
): AutoMovieArchetypeQuadrupedGait.TimingReader {
  return requireArchetypeFixture(prepareTimingQuadrupedGaitArchetype(...args));
}

describe("prepareTimingQuadrupedGaitArchetype", (): void => {
  test("returns every invalid preparation coordinate before sampling a speed", (): void => {
    const result: ReturnType<typeof AutoMovieArchetypeQuadrupedGait.prepareTiming> =
      AutoMovieArchetypeQuadrupedGait.prepareTiming(source(), "walk", 2, 0);
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map(({ path, value }) => [path, value]), [
      ["$input.withers", 0],
      ["$input.tempo", 2],
      ["$input.gait", "walk"],
    ]);
  });

  test("reports a speed miss and keeps the prepared reader usable on both boundaries", (): void => {
    const prepared: ReturnType<typeof AutoMovieArchetypeQuadrupedGait.prepareTiming> =
      AutoMovieArchetypeQuadrupedGait.prepareTiming(source(), "canter");
    assert.ok(prepared.success);
    const failed: ReturnType<typeof prepared.value> = prepared.value(7);
    assert.ok(!failed.success);
    assert.equal(failed.value, null);
    assert.deepEqual(failed.errors.map(({ path, value, feasible }) => [path, value, feasible]), [
      ["$input.speed", 7, { kind: "range", minimum: 2, maximum: 6, unit: "m/s" }],
    ]);
    for (const speed of [6, 2]) {
      const read: ReturnType<typeof prepared.value> = prepared.value(speed);
      assert.ok(read.success);
      assert.equal(read.value.stride, speed / 2);
    }
  });

  test("scales speed and period by the square root of the height ratio, but not the duties", (): void => {
    // Withers 4 m doubles both scales, so 8 m/s reads the 4 m/s midpoint of
    // the rows: period 2 s, spread 1/2 s, fore stance 5/8 s, hind stance 7/8 s.
    // Tempo 1/2 adds half the spread before scaling: (2 + 1/4) * 2 = 9/2.
    assert.deepEqual(
      requireArchetypeFixture(prepared(source(), "canter", 1 / 2, 4)(8)),
      { stride: 9 / 2, deviation: 1, duty: 5 / 16, hindDuty: 7 / 16 },
    );
  });

  test("keeps declared speed and time for an absolute table", (): void => {
    assert.deepEqual(
      requireArchetypeFixture(prepared(source("absolute"), "canter", 1 / 2, 4)(4)),
      { stride: 9 / 4, deviation: 1 / 2, duty: 5 / 16, hindDuty: 7 / 16 },
    );
  });

  test("changes the period by tempo while both duty fractions stay", (): void => {
    const slow: AutoMovieArchetypeQuadrupedGait.ITiming =
      requireArchetypeFixture(prepared(source(), "canter", -1)(4));
    const fast: AutoMovieArchetypeQuadrupedGait.ITiming =
      requireArchetypeFixture(prepared(source(), "canter", 1)(4));
    assert.equal(slow.stride, 2 - 1 / 2);
    assert.equal(fast.stride, 2 + 1 / 2);
    assert.equal(slow.duty, fast.duty);
    assert.equal(slow.hindDuty, fast.hindDuty);
  });

  test("omits the hind duty when no bracket row separates it", (): void => {
    const table: AutoMovieArchetypeQuadrupedGait.ClockSource = source();
    const canter: AutoMovieArchetypeQuadrupedGait.IGait | undefined =
      table.table.gaits.canter;
    assert.ok(canter !== undefined, "the source has a canter");
    const [row] = canter.rows;
    assert.ok(row !== undefined, "the canter has a row");
    const shared: AutoMovieArchetypeQuadrupedGait.ClockSource = {
      ...table,
      table: {
        ...table.table,
        gaits: {
          canter: {
            ...canter,
            rows: [row, { ...row, speed: 6 }],
          },
        },
      },
    };
    assert.deepEqual(
      requireArchetypeFixture(prepared(shared, "canter")(4)),
      { stride: 1, deviation: 1 / 4, duty: 1 / 2 },
    );
  });

  test("admits both ends of the scaled speed range and refuses beyond them", (): void => {
    const timing: AutoMovieArchetypeQuadrupedGait.TimingReader =
      prepared(source(), "canter", 0, 4);
    assert.equal(requireArchetypeFixture(timing(4)).stride, 2);
    assert.equal(requireArchetypeFixture(timing(12)).stride, 6);
    for (const speed of [4 - 2 ** -48, 12 + 2 ** -48, 1])
      assertArchetypeRefused(timing(speed), { archetype: "analytic gait", axis: "speed", value: speed });
  });

  test("reads a single observed row as a point, never an invented band", (): void => {
    // A 0.6 s cycle with 0.3 s fore and 0.24 s hind support gives duties 1/2 and 2/5.
    const table: AutoMovieArchetypeQuadrupedGait.ClockSource = source("absolute");
    const canter: AutoMovieArchetypeQuadrupedGait.IGait | undefined = table.table.gaits.canter;
    assert.ok(canter !== undefined, "the source has a canter");
    const point: AutoMovieArchetypeQuadrupedGait.ClockSource = {
      ...table,
      table: {
        ...table.table,
        gaits: {
          canter: { ...canter, rows: [{ speed: 2.5, stride: 0.6, deviation: 0, stance: 0.3, hindStance: 0.24 }] },
        },
      },
    };
    const timing: AutoMovieArchetypeQuadrupedGait.TimingReader =
      prepared(point, "canter", 1);
    const value: AutoMovieArchetypeQuadrupedGait.ITiming = requireArchetypeFixture(timing(2.5));
    assert.equal(value.stride, 0.6);
    assert.equal(value.deviation, 0);
    assert.ok(Math.abs(value.duty - 1 / 2) <= 1e-15 && Math.abs(value.hindDuty! - 2 / 5) <= 1e-15, JSON.stringify(value));
    for (const speed of [2.5 - 1e-8, 2.5 + 1e-8])
      assertArchetypeRefused(timing(speed), { archetype: "analytic gait", axis: "speed", value: speed });
  });

  test("refuses tempo, height and gait outside the table before any sampling", (): void => {
    for (const tempo of [-1 - 2 ** -52, 2])
      assertArchetypeRefused(
        prepareTimingQuadrupedGaitArchetype(source(), "canter", tempo),
        { archetype: "analytic gait", axis: "tempo", value: tempo },
      );
    assertArchetypeRefused(
      prepareTimingQuadrupedGaitArchetype(source(), "canter", 0, 0),
      { archetype: "analytic gait", axis: "withers", value: 0 },
    );
    assertArchetypeRefused(
      prepareTimingQuadrupedGaitArchetype(source(), "walk"),
      { archetype: "analytic gait", axis: "gait", value: "walk" },
    );
  });

  test("returns the independent clock inputs and retains the declared speed boundary", (): void => {
    const refused = AutoMovieArchetypeQuadrupedGait.timing(source(), "walk", 4, 2, 0);
    assert.ok(!refused.success);
    assert.equal(refused.value, null);
    assert.deepEqual(refused.errors.map(({ path, value }) => [path, value]), [
      ["$input.withers", 0], ["$input.tempo", 2], ["$input.gait", "walk"],
    ]);
    const speed = AutoMovieArchetypeQuadrupedGait.timing(source(), "canter", 7);
    assert.ok(!speed.success);
    assert.deepEqual(speed.errors.map(({ path, value, feasible }) => [path, value, feasible]), [
      ["$input.speed", 7, { kind: "range", minimum: 2, maximum: 6, unit: "m/s" }],
    ]);
  });

  test("looks the gait up once in preparation and never while sampling", (): void => {
    const table: AutoMovieArchetypeQuadrupedGait.ClockSource = source();
    const gaits: AutoMovieArchetypeQuadrupedGait.ITable["gaits"] =
      table.table.gaits;
    let lookups: number = 0;
    const counted: AutoMovieArchetypeQuadrupedGait.ClockSource = {
      archetype: table.archetype,
      table: {
        ...table.table,
        get gaits(): AutoMovieArchetypeQuadrupedGait.ITable["gaits"] {
          lookups++;
          return gaits;
        },
      },
    };
    const timing: AutoMovieArchetypeQuadrupedGait.TimingReader = prepared(counted, "canter");
    assert.equal(lookups, 1);
    const speeds: number[] = [2, 6, 4, 3, 5, 2.5];
    for (const speed of [...speeds, ...speeds.reverse()]) requireArchetypeFixture(timing(speed));
    assert.equal(lookups, 1);
  });

  // Work-count guard after SciPy `test_bracket.py` (evaluations derived from
  // the iteration count): each row is copied once in preparation, and each
  // speed probes at most ceil(log2(rows - 1)) row speeds and no other field.
  test("copies each row once and bisects row speeds logarithmically per sample as the table grows", (): void => {
    interface IRowReads {
      speed: number;
      other: number;
    }
    /**
     * Rows at speeds 1..n with a quadratic stride, so each segment has its own
     * slope, and a spread and stance below every stride.
     */
    function counted(n: number, reads: IRowReads): AutoMovieArchetypeQuadrupedGait.ClockSource {
      const table: AutoMovieArchetypeQuadrupedGait.ClockSource = source();
      const canter: AutoMovieArchetypeQuadrupedGait.IGait | undefined = table.table.gaits.canter;
      assert.ok(canter !== undefined, "the source has a canter");
      const rows: IAutoMovieGaitTable.IRow[] = Array.from({ length: n }, (_unused: unknown, i: number): IAutoMovieGaitTable.IRow => ({
        get speed(): number {
          ++reads.speed;
          return i + 1;
        },
        get stride(): number {
          ++reads.other;
          return 2 + (i * i) / 8;
        },
        get deviation(): number {
          ++reads.other;
          return i / 16;
        },
        get stance(): number {
          ++reads.other;
          return 1;
        },
      }));
      return { ...table, table: { ...table.table, gaits: { canter: { ...canter, rows } } } };
    }
    /** Linear interpolation of a row field by an independent linear scan. */
    function blend(n: number, at: number, field: (i: number) => number): number {
      let i: number = 0;
      while (i < n - 2 && i + 2 <= at) ++i;
      return field(i) + (field(i + 1) - field(i)) * (at - (i + 1));
    }
    const stride = (i: number): number => 2 + (i * i) / 8;
    const deviation = (i: number): number => i / 16;

    for (const n of [3, 33, 129]) {
      const slow: IRowReads = { speed: 0, other: 0 };
      const fast: IRowReads = { speed: 0, other: 0 };
      // Withers 4 m on a 1 m reference doubles speed and period.
      const readers: readonly [AutoMovieArchetypeQuadrupedGait.TimingReader, IRowReads, number][] = [
        [prepared(counted(n, slow), "canter", -1 / 2, 4), slow, -1 / 2],
        [prepared(counted(n, fast), "canter", 1, 4), fast, 1],
      ];
      // Stride and spread once per row and stance for the fore and the
      // defaulted hind contact; the two end speeds and one speed per row.
      for (const [, reads] of readers) {
        assert.equal(reads.other, 4 * n, `n=${n}`);
        assert.equal(reads.speed, n + 2, `n=${n}`);
      }
      const probes: number = Math.ceil(Math.log2(n - 1));
      const speeds: number[] = [2, 2 * n, 3, n + 0.5, 2 * n - 0.25, n, 2.5, n + 1.75];
      const order: number[] = [
        ...speeds,
        ...[...speeds].reverse(),
        ...speeds.filter((_unused: number, k: number): boolean => k % 2 === 1),
        ...speeds.filter((_unused: number, k: number): boolean => k % 2 === 0),
      ];
      for (const [k, speed] of order.entries()) {
        const [timing, reads, tempo] = readers[k % 2]!;
        const before: IRowReads = { ...reads };
        const value: AutoMovieArchetypeQuadrupedGait.ITiming = requireArchetypeFixture(timing(speed));
        assert.equal(reads.other, before.other, `n=${n} speed=${speed}`);
        assert.ok(reads.speed - before.speed <= probes, `n=${n} speed=${speed} read ${reads.speed - before.speed} speeds`);
        const similar: number = speed / 2;
        const period: number = blend(n, similar, stride);
        const spread: number = blend(n, similar, deviation);
        assert.ok(Math.abs(value.stride - (period + tempo * spread) * 2) <= 1e-12, `n=${n} speed=${speed}`);
        assert.ok(Math.abs(value.deviation - spread * 2) <= 1e-12, `n=${n} speed=${speed}`);
        assert.ok(Math.abs(value.duty - 1 / period) <= 1e-12, `n=${n} speed=${speed}`);
      }
    }
  });
});
