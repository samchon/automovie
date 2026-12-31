import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { HUMAN_TEST_FACES } from "../../test/skin-rig/HUMAN_TEST_FACES";
import type { IHumanTongueSupportQuery } from "./IHumanTongueSupportQuery";
import { humanMouthCrownLingualBounds } from "./humanMouthCrownLingualBounds";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { reflectHumanTooth } from "./reflectHumanTooth";

/**
 * Each section builder takes one cross product to erect the crown frame.
 * Reflection, the placement key and triangle cuts take none. Verify that
 * correspondence on the full build before counting the deduplicated one.
 */
function counted(read: () => number[]) {
  const builds = vi.spyOn(AutoMovieGeometrySolidVector, "cross");
  try {
    const values = read();
    return { values, builds: builds.mock.calls.length };
  } finally {
    builds.mockRestore();
  }
}

/** Direct un-culled reference slicing every triangle of every non-missing tooth against every query. */
function bruteForceCrownBounds(
  teeth: readonly IAutoMovieHumanToothPlacement[],
  queries: readonly IHumanTongueSupportQuery[],
): number[] {
  const bounds: number[] = queries.map((): number => Infinity);
  const cut = (corners: readonly AutoMovieVector3Tuple[]): void =>
    queries.forEach(({ x, from, to }: IHumanTongueSupportQuery, i: number): void => {
      const ends: [number, number][] = [];
      corners.forEach((a: AutoMovieVector3Tuple, k: number): void => {
        const b: AutoMovieVector3Tuple = corners[(k + 1) % corners.length]!;
        if (a[0] < x === b[0] < x) return;
        const t: number = (x - a[0]) / (b[0] - a[0]);
        ends.push([a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]);
      });
      if (ends.length !== 2) return;
      const [low, high] = ends.sort((a, b): number => a[0] - b[0]) as [
        [number, number],
        [number, number],
      ];
      if (high[0] < from || low[0] > to) return;
      const rise: number = high[0] - low[0];
      for (const y of [Math.max(low[0], from), Math.min(high[0], to)]) {
        const t: number = rise > 0 ? (y - low[0]) / rise : 0;
        bounds[i] = Math.min(bounds[i]!, low[1] + t * (high[1] - low[1]));
      }
      if (rise === 0) bounds[i] = Math.min(bounds[i]!, high[1]);
    });
  for (const tooth of teeth) {
    if (tooth.crown.missing) continue;
    const placed = tooth.side === "left" ? reflectHumanTooth(tooth) : tooth;
    const crown = humanToothCrownSections(placed);
    // Use the original pointwise frame here. Calling the prepared
    // evaluator on both paths would hide a repeated origin read.
    const rings: AutoMovieVector3Tuple[][] = crown.rows.map(
      ({ above, outline }) =>
        outline.map(([side, front]): AutoMovieVector3Tuple => AutoMovieGeometrySolidVector.combine([
          [1, placed.neck],
          [above, crown.axis],
          [side, crown.u],
          [front, crown.v],
        ])),
    );
    rings.push(rings[0]!.map((): AutoMovieVector3Tuple => crown.tip));
    for (let r: number = 1; r < rings.length; ++r) {
      const [below, above] = [rings[r - 1]!, rings[r]!];
      below.forEach((point: AutoMovieVector3Tuple, k: number): void => {
        const next: number = (k + 1) % below.length;
        cut([point, below[next]!, above[next]!]);
        cut([point, above[next]!, above[k]!]);
      });
    }
  }
  return bounds;
}

describe("humanMouthCrownLingualBounds", (): void => {
  test("matches brute-force slicing on symmetric and asymmetric dentitions while deduplicating reflected crowns and avoiding per-triangle query scans", (): void => {
    const { mouth } = HUMAN_TEST_FACES.middle;
    const { tongue } = mouth;
    const queries: IHumanTongueSupportQuery[] = Array.from({ length: 11 }, (_, i) => ({
      x: tongue.back + (i / 10) * (tongue.tip - tongue.back),
      from: tongue.floor,
      to: tongue.dorsum,
    }));

    const wrap = (
      teeth: readonly IAutoMovieHumanToothPlacement[],
    ): {
      readonly teeth: readonly IAutoMovieHumanToothPlacement[];
      readonly queries: readonly IHumanTongueSupportQuery[];
      readonly counts: () => { readonly neckReads: number; readonly queryReads: number };
    } => {
      let neckReads: number = 0;
      let queryReads: number = 0;
      const wrappedTeeth = teeth.map(
        (tooth): IAutoMovieHumanToothPlacement =>
          new Proxy(tooth, {
            get(target, prop, receiver) {
              if (prop === "neck") ++neckReads;
              return Reflect.get(target, prop, receiver);
            },
          }),
      );
      const wrappedQueries = queries.map(
        (q): IHumanTongueSupportQuery =>
          new Proxy(q, {
            get(target, prop, receiver) {
              if (prop === "x") ++queryReads;
              return Reflect.get(target, prop, receiver);
            },
          }),
      );
      return {
        teeth: wrappedTeeth,
        queries: wrappedQueries,
        counts: () => ({ neckReads, queryReads }),
      };
    };

    // Symmetric adult dentition: exact parity on canonical order, plus a left-first
    // proxy order where right-side proxies are skipped by symmetric crown deduplication.
    const leftFirst: IAutoMovieHumanToothPlacement[] = [
      ...mouth.teeth.filter((t) => t.side === "left"),
      ...mouth.teeth.filter((t) => t.side === "right"),
    ];
    const fastProbe = wrap(leftFirst);
    const { values: fast, builds } = counted(() =>
      humanMouthCrownLingualBounds(fastProbe.teeth, fastProbe.queries));
    const fastCounts = fastProbe.counts();

    const refProbe = wrap(leftFirst);
    const { values: ref, builds: full } = counted(() =>
      bruteForceCrownBounds(refProbe.teeth, refProbe.queries));
    assert.equal(full, leftFirst.filter(({ crown }) => !crown.missing).length);
    assert.ok(builds > 0 && builds <= full / 2, `${builds} sections for ${full / 2} reflected pairs`);
    const refCounts = refProbe.counts();
    const canonical: number[] = humanMouthCrownLingualBounds(mouth.teeth, queries);

    assert.equal(fast.length, ref.length);
    for (let i: number = 0; i < ref.length; ++i) {
      assert.ok(Object.is(fast[i], ref[i]), `query ${i}: fast ${fast[i]} vs ref ${ref[i]}`);
      assert.ok(Object.is(canonical[i], ref[i]), `canonical query ${i}: ${canonical[i]} vs ${ref[i]}`);
    }

    // Optimized path reads each query scalar once and skips reflected duplicates
    // before building crown sections (only 1 neck read per tooth for key/reflection).
    assert.equal(fastCounts.queryReads, queries.length);
    assert.ok(
      fastCounts.neckReads <= leftFirst.length * 2,
      `expected symmetric crown deduplication to skip right-side crown builds: fast=${fastCounts.neckReads}`,
    );
    // Positive control: the un-culled baseline builds all crowns and scans all queries per triangle.
    assert.ok(refCounts.queryReads > 10_000, `baseline query reads ${refCounts.queryReads}`);
    assert.ok(refCounts.neckReads > 500, `baseline neck reads ${refCounts.neckReads}`);

    // Asymmetric dentition: shifting one left molar inward must tighten the bound identically.
    const asymmetric: IAutoMovieHumanToothPlacement[] = mouth.teeth.map((tooth) =>
      tooth.name === "lower.left.firstMolar"
        ? { ...tooth, neck: [tooth.neck[0], tooth.neck[1], tooth.neck[2] + 2.5] }
        : tooth,
    );
    const { values: fastAsym, builds: edited } = counted(() =>
      humanMouthCrownLingualBounds(asymmetric, queries));
    assert.equal(edited, builds + 1);
    const refAsym: number[] = bruteForceCrownBounds(asymmetric, queries);
    for (let i: number = 0; i < refAsym.length; ++i)
      assert.ok(Object.is(fastAsym[i], refAsym[i]), `asymmetric query ${i}: ${fastAsym[i]} vs ${refAsym[i]}`);
    assert.ok(
      fastAsym.some((value, i) => value < fast[i]! - 1),
      "asymmetric inward left molar must tighten at least one lingual bound",
    );
  });
});

test.each([16, 32])("the same crowns in %i slots share a section while the direct slice visits each point", (count) => {
  const tooth = HUMAN_TEST_FACES.middle.mouth.teeth.find((one) =>
    one.side === "right" && !one.crown.missing)!;
  const { tip, rows } = humanToothCrownSections(tooth);
  const points = rows.reduce((sum, row) => sum + row.outline.length, 0);
  const queries = [{ x: tip[0], from: tip[1] - 20, to: tip[1] + 20 }];
  let origins = 0;
  const placed = { ...tooth, get neck() { ++origins; return tooth.neck; } };
  const teeth = Array.from({ length: count }, () => placed);
  const { values: actual, builds } = counted(() => humanMouthCrownLingualBounds(teeth, queries));
  const setup = origins;
  origins = 0;
  const { values: expected, builds: full } = counted(() => bruteForceCrownBounds(teeth, queries));
  assert.equal(full, count);
  assert.equal(builds, 1);
  assert.ok(Number.isFinite(expected[0]));
  assert.deepEqual(actual, expected);
  assert.ok(setup <= count + 1, String(setup));
  assert.ok(origins >= points * count, JSON.stringify({ origins, points }));
});
