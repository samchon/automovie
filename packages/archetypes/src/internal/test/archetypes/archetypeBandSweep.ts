import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * Sweep seeds over one cited dimension of one archetype and report every way it leaves its band.
 *
 * The dimension is measured on the produced model at its own site, by the row's `measure`, never read from the producer's record of what it drew, and the band is the row's own statement of the cited values, so a producer whose band or geometry drifts from the citation fails here.
 *
 * Over `archetypeBandSweep.SEEDS` seeds every measured value must lie inside the band, and where the band has width the values must span at least `COVERAGE` of it: a producer that ignores its seed, or draws from a narrower band, fails the second.
 *
 * A sweep of no row is itself a finding, so a caller whose band table lost every dimension cannot pass.
 *
 * @param rows The dimensions to sweep.
 * @returns One line per finding, with the measured numbers; empty when at least one row is swept and every row holds.
 */
export function archetypeBandSweep(
  rows: readonly archetypeBandSweep.IRow[],
): string[] {
  return archetypeBandSweep.measure(rows, (seed) => seed);
}

/** Companion types and constants of {@link archetypeBandSweep}. */
export namespace archetypeBandSweep {
  /** Observe every row from a single prepared sample for each seed. */
  export function measure<Sample>(
    rows: readonly IRow<Sample>[],
    sample: (seed: number) => Sample,
  ): string[] {
    if (rows.length === 0) return ["no banded dimension to sweep"];
    const measured = rows.map((row) => ({
      row,
      low: Infinity,
      high: -Infinity,
    }));
    for (let seed: number = 0; seed < SEEDS; ++seed) {
      const value: Sample = sample(seed);
      for (const result of measured) {
        const observed: number = result.row.measure(value);
        result.low = Math.min(result.low, observed);
        result.high = Math.max(result.high, observed);
      }
    }
    const findings: string[] = [];
    for (const { row, low, high } of measured) {
      const slack: number =
        row.tolerance ?? 1e-9 * Math.max(1, Math.abs(row.maximum));
      if (low < row.minimum - slack || high > row.maximum + slack)
        findings.push(
          `${row.name}: measured ${low} to ${high}, outside ${row.minimum} to ${row.maximum} (${cited(row.source)})`,
        );
      else if (
        row.limit !== true &&
        row.maximum - row.minimum > 2 * slack &&
        high - low < COVERAGE * (row.maximum - row.minimum)
      )
        findings.push(
          `${row.name}: measured ${low} to ${high} covers less than ${COVERAGE} of ${row.minimum} to ${row.maximum} (${cited(row.source)})`,
        );
    }
    return findings;
  }

  /**
   * Sweep all `SEEDS` draws via `draw(seed)` and verify genuine produced 3D
   * models via `produce(seed)` on every distinct discrete outcome (when at most
   * `DISCRETE_LIMIT` distinct drawn states occur) and on every row's arg-min,
   * arg-max, and interior sample seeds `[0, 1, 2]` for continuous bands.
   *
   * Both the 200-seed draw pass and the produced-model pass must stay inside
   * `[minimum, maximum]` and span `COVERAGE`, and each produced measurement
   * must agree with its drawn value within `row.tolerance` (or `matchTolerance`).
   */
  export function verify<Drawn, Produced>(
    rows: readonly IVerifyRow<Drawn, Produced>[],
    options: {
      readonly draw: (seed: number) => Drawn;
      readonly produce: (seed: number) => Produced;
      readonly key?: (drawn: Drawn) => string;
    },
  ): string[] {
    if (rows.length === 0) return ["no banded dimension to sweep"];
    const drawnStats = rows.map((row) => ({
      row,
      low: Infinity,
      high: -Infinity,
      lowSeed: 0,
      highSeed: 0,
    }));
    const drawnBySeed: Drawn[] = [];
    const distinct = new Map<string, number>();
    let discrete: boolean = true;
    const keyOf = options.key ?? ((value: Drawn): string => JSON.stringify(value));
    for (let seed: number = 0; seed < SEEDS; ++seed) {
      const value: Drawn = options.draw(seed);
      drawnBySeed.push(value);
      if (discrete) {
        const key: string = keyOf(value);
        if (!distinct.has(key)) {
          distinct.set(key, seed);
          if (distinct.size > DISCRETE_LIMIT) discrete = false;
        }
      }
      for (const stat of drawnStats) {
        const observed: number = stat.row.drawn(value);
        if (observed < stat.low) {
          stat.low = observed;
          stat.lowSeed = seed;
        }
        if (observed > stat.high) {
          stat.high = observed;
          stat.highSeed = seed;
        }
      }
    }
    const findings: string[] = [];
    for (const { row, low, high } of drawnStats) {
      const slack: number =
        row.tolerance ?? 1e-9 * Math.max(1, Math.abs(row.maximum));
      if (low < row.minimum - slack || high > row.maximum + slack)
        findings.push(
          `${row.name} (drawn): measured ${low} to ${high}, outside ${row.minimum} to ${row.maximum} (${cited(row.source)})`,
        );
      else if (
        row.limit !== true &&
        row.maximum - row.minimum > 2 * slack &&
        high - low < COVERAGE * (row.maximum - row.minimum)
      )
        findings.push(
          `${row.name} (drawn): measured ${low} to ${high} covers less than ${COVERAGE} of ${row.minimum} to ${row.maximum} (${cited(row.source)})`,
        );
    }
    const seedsToProduce = new Set<number>([0, 1, 2]);
    if (discrete) {
      for (const seed of distinct.values()) seedsToProduce.add(seed);
    }
    for (const stat of drawnStats) {
      seedsToProduce.add(stat.lowSeed);
      seedsToProduce.add(stat.highSeed);
    }
    const producedStats = rows.map((row) => ({
      row,
      low: Infinity,
      high: -Infinity,
    }));
    for (const seed of seedsToProduce) {
      if (seed < 0 || seed >= SEEDS) continue;
      const produced: Produced = options.produce(seed);
      const drawn: Drawn = drawnBySeed[seed]!;
      for (const stat of producedStats) {
        const { row } = stat;
        const observed: number = row.measure(produced);
        stat.low = Math.min(stat.low, observed);
        stat.high = Math.max(stat.high, observed);
        const matchSlack: number =
          row.matchTolerance ??
          row.tolerance ??
          1e-9 * Math.max(1, Math.abs(row.maximum));
        const expected: number = row.drawn(drawn);
        if (Math.abs(observed - expected) > matchSlack)
          findings.push(
            `${row.name}@${seed}: produced ${observed} differs from drawn ${expected} by more than ${matchSlack}`,
          );
      }
    }
    for (const { row, low, high } of producedStats) {
      const slack: number =
        row.tolerance ?? 1e-9 * Math.max(1, Math.abs(row.maximum));
      if (low < row.minimum - slack || high > row.maximum + slack)
        findings.push(
          `${row.name}: measured ${low} to ${high}, outside ${row.minimum} to ${row.maximum} (${cited(row.source)})`,
        );
      else if (
        row.limit !== true &&
        row.maximum - row.minimum > 2 * slack &&
        high - low < COVERAGE * (row.maximum - row.minimum)
      )
        findings.push(
          `${row.name}: measured ${low} to ${high} covers less than ${COVERAGE} of ${row.minimum} to ${row.maximum} (${cited(row.source)})`,
        );
    }
    return findings;
  }

  const DISCRETE_LIMIT: number = 16;

  const cited = (source: string | IAutoMovieModelSource): string =>
    typeof source === "string" ? source : JSON.stringify(source);

  /** How many seeds are swept: the 200 of the archetype campaign's acceptance law (#3365). */
  export const SEEDS: number = 200;

  /** The share of a band the swept values must span: the 80 % floor of #3368. A uniform draw of 200 values spans 99 % on average, so this fails only a producer that does not vary the dimension across its band. */
  export const COVERAGE: number = 0.8;

  /** One cited dimension of one archetype. */
  export interface IRow<Sample = number> {
    /** What is measured, such as `office chair seat height`. */
    name: string;

    /** The dimension measured on the archetype produced for a seed, in the band's unit. */
    measure(sample: Sample): number;

    /** The least cited value. */
    minimum: number;

    /** The greatest cited value. */
    maximum: number;

    /** The citation. */
    source: string | IAutoMovieModelSource;

    /** True for a limit the dimension must respect without filling it, such as a code minimum with an open upper end; the coverage check is skipped. */
    limit?: boolean;

    /** Absolute slack on both ends, for a measure that goes through trigonometry; a billionth of the maximum when absent. */
    tolerance?: number;
  }

  /** One cited dimension verified across all `SEEDS` draws and produced 3D models. */
  export interface IVerifyRow<Drawn, Produced> extends IRow<Produced> {
    /** The drawn value across all `SEEDS` seeds used to locate extrema and distinct outcomes. */
    drawn(sample: Drawn): number;

    /** Optional slack between produced geometry and drawn value; defaults to `tolerance`. */
    matchTolerance?: number;
  }
}
