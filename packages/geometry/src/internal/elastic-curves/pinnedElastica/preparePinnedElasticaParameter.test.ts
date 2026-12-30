import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { ELLPE_P } from "../../special-functions/ellipticIntegrals/ELLPE_P";
import { bracketedNewton } from "../../numeric-search/bracketedSearch/bracketedNewton";
import { bracketedRoot } from "../../numeric-search/bracketedSearch/bracketedRoot";
import { PINNED_ELASTICA_HIGHEST } from "./PINNED_ELASTICA_HIGHEST";
import { PINNED_ELASTICA_TOLERANCE } from "./PINNED_ELASTICA_TOLERANCE";
import { pinnedElasticaChord } from "./pinnedElasticaChord";
import { pinnedElasticaChordAndSlope } from "./pinnedElasticaChordAndSlope";
import { pinnedElasticaCurvature } from "./pinnedElasticaCurvature";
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

  test("Certify pinned rod curvature at the consuming hinge", () => {
    for (const ratio of [1 - 1e-6, 1 - 1e-9, 0.85, 0.2, 0, -0.2]) {
      let low = 0;
      let high = PINNED_ELASTICA_HIGHEST;
      for (let i = 0; i < 80; ++i) {
        const middle = (low + high) / 2;
        if (pinnedElasticaChord(middle) > ratio) low = middle;
        else high = middle;
      }
      const above = pinnedElasticaChord(low) - ratio;
      const below = ratio - pinnedElasticaChord(high);
      assert.ok(above >= 0 && below >= 0 && Math.max(above, below) < 1e-14);
      const first = Object.getOwnPropertyDescriptor(ELLPE_P, "0")!;
      let probes = 0;
      Object.defineProperty(ELLPE_P, "0", { get() { ++probes; return first.value; } });
      try {
        const read = preparePinnedElasticaParameter();
        assert.equal(probes, 1);
        assert.equal(read(1), 0);
        assert.throws(() => read(-1));
        assert.equal(probes, 1);
        for (const links of [8, 16]) {
          const length = links / 4;
          probes = 0;
          const m = read(ratio);
          assert.equal(read(ratio), m);
          assert.ok(probes > 0 && probes <= 24);
          assert.ok(Math.abs(pinnedElasticaChord(m) - ratio) <= PINNED_ELASTICA_TOLERANCE);
          const rate = pinnedElasticaCurvature(m, length);
          for (const end of [low, high]) {
            const reference = pinnedElasticaCurvature(end, length);
            let angle = 0;
            let position = 0;
            for (let j = 1; j < links; ++j) {
              angle += Math.abs(rate - reference) * length / links;
              position += angle * length / links;
            }
            assert.ok(angle < 1e-6 && position < length * 1e-6, JSON.stringify({ ratio, angle, position }));
          }
        }
      } finally {
        Object.defineProperty(ELLPE_P, "0", first);
      }
    }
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

test("equal chord tolerance costs fewer probes than halving the parameter interval", () => {
  const read = preparePinnedElasticaParameter();
  const first = Object.getOwnPropertyDescriptor(ELLPE_P, "0")!;
  for (const m of [0.05, 0.53, 0.9, 0.999]) {
    const target = pinnedElasticaChord(m);
    let probes = 0;
    let answer: number;
    try {
      Object.defineProperty(ELLPE_P, "0", { get() { ++probes; return first.value; } });
      answer = read(target);
    } finally {
      Object.defineProperty(ELLPE_P, "0", first);
    }
    assert.ok(Math.abs(pinnedElasticaChord(answer) - target) <= PINNED_ELASTICA_TOLERANCE);
    let low = 0;
    let high = PINNED_ELASTICA_HIGHEST;
    let halves = 0;
    for (;;) {
      const at = (low + high) / 2;
      const delta = pinnedElasticaChord(at) - target;
      ++halves;
      if (Math.abs(delta) <= PINNED_ELASTICA_TOLERANCE) break;
      assert.ok(halves < 64);
      if (delta > 0) low = at;
      else high = at;
    }
    assert.ok(probes > 0 && probes < halves);
  }
});
