import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { bracketedNewton } from "../../numeric-search/bracketedSearch/bracketedNewton";
import { bracketedRoot } from "../../numeric-search/bracketedSearch/bracketedRoot";
import { PINNED_ELASTICA_HIGHEST } from "./PINNED_ELASTICA_HIGHEST";
import { PINNED_ELASTICA_TOLERANCE } from "./PINNED_ELASTICA_TOLERANCE";
import { pinnedElasticaChord } from "./pinnedElasticaChord";
import { pinnedElasticaChordAndSlope } from "./pinnedElasticaChordAndSlope";
import { preparePinnedElasticaParameter } from "./preparePinnedElasticaParameter";

describe("preparePinnedElasticaParameter", () => {
  const parameter = preparePinnedElasticaParameter();

  test("inverts the chord's share of the arc", () => {
    for (const m of [0.05, 0.5, 0.9, 0.999])
      assert.ok(Math.abs(parameter(pinnedElasticaChord(m)) - m) <= 1e-10, `m ${m}`);
  });

  test("uses the derived visual parameter tolerance (G13)", () => {
    assert.equal(PINNED_ELASTICA_TOLERANCE, 1e-6);
  });

  test("matches analytic derivative and cuts root probes via bracketedNewton (NM24.2)", () => {
    let totalNewtonProbes: number = 0;
    let totalRootProbes: number = 0;
    for (const m of [1e-4, 0.05, 0.5, 0.9, 0.999]) {
      const { chord, slope } = pinnedElasticaChordAndSlope(m);
      assert.equal(chord, pinnedElasticaChord(m));
      const h: number = Math.min(1e-6, m / 4, (1 - m) / 4);
      const central: number =
        (pinnedElasticaChord(m + h) - pinnedElasticaChord(m - h)) / (2 * h);
      assert.ok(
        Math.abs(slope - central) <= 1e-6 * Math.abs(slope),
        `slope mismatch at m=${m}: ${slope} vs ${central}`,
      );
      const ratio: number = chord;
      const bracketLow: number = ratio <= 0 ? 0.8 : 0;
      const high: number =
        ratio > 0
          ? Math.min(PINNED_ELASTICA_HIGHEST, (1 - ratio) * (1 + 1e-12) + 1e-12)
          : PINNED_ELASTICA_HIGHEST;
      let newtonProbes: number = 0;
      const newtonM: number = bracketedNewton(
        (at: number) => {
          newtonProbes += 1;
          const pair = pinnedElasticaChordAndSlope(at);
          return {
            value: pair.chord - ratio,
            slope: pair.slope,
            noise: 8 * Number.EPSILON,
          };
        },
        bracketLow,
        high,
        false,
        PINNED_ELASTICA_TOLERANCE,
      );
      let rootProbes: number = 0;
      bracketedRoot(
        (at: number): number => {
          rootProbes += 1;
          return pinnedElasticaChord(at) - ratio;
        },
        0,
        PINNED_ELASTICA_HIGHEST,
        1e-12,
      );
      totalNewtonProbes += newtonProbes;
      totalRootProbes += rootProbes;
      assert.ok(Math.abs(newtonM - m) <= 1e-10, `Newton root at m=${m}`);
      assert.ok(
        newtonProbes <= 10,
        `expected <= 10 Newton probes at m=${m}, got ${newtonProbes}`,
      );
      assert.ok(
        newtonProbes < rootProbes,
        `expected fewer Newton probes (${newtonProbes}) than bracketedRoot (${rootProbes}) at m=${m}`,
      );
    }
    assert.ok(
      totalNewtonProbes * 2 <= totalRootProbes,
      `expected >= 2x probe reduction, got ${totalNewtonProbes} vs ${totalRootProbes}`,
    );
  });

  test("returns the straight rod for a share of one or more", () => {
    assert.equal(parameter(1), 0);
    assert.equal(parameter(1.2), 0);
  });

  test("refuses a share no shape below the highest parameter reaches", () => {
    assert.throws(() => parameter(pinnedElasticaChord(PINNED_ELASTICA_HIGHEST)), /shortens to/);
    assert.throws(() => parameter(-1));
  });
});
