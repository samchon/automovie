import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";
import { humanConicLoftPart } from "./humanConicLoftPart";
import { humanConicLoftSampled } from "./humanConicLoftSampled";

/**
 * Synthetic tube on a tilted straight axis with station-varying extremes and
 * no reliefs, so `finest` comes from `phase` alone. No specimen constants.
 */
function makeTube(): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 30, 75, 140, 210];
  const rows: number[][] = [];
  for (const [u, v] of [
    [40, 4],
    [3, 1],
    [-38, -3],
    [-2, -1],
  ] as const) {
    rows.push(
      knots.map(
        (_: number, m: number): number =>
          u * (1 + 0.1 * Math.sin(knots[m]! / 53)) + 0.3 * Math.cos(knots[m]! / 37),
      ),
    );
    rows.push(
      knots.map(
        (_: number, m: number): number =>
          v * (1 + 0.08 * Math.cos(knots[m]! / 41)) + 0.2 * Math.sin(knots[m]! / 29),
      ),
    );
  }
  for (let arc = 0; arc < 4; ++arc)
    rows.push(
      knots.map(
        (_: number, m: number): number =>
          0.42 + 0.05 * Math.sin(m + arc * 1.7) + 0.01 * arc,
      ),
    );
  return {
    name: "synthetic.tube",
    centres: [
      [12, -5, 3],
      [14, 20, 2],
    ],
    halves: [],
    up: [0.2, 1, 0.1],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values: rows,
  };
}

function spacedCount(turn: number, pitch: number): number {
  const family: IAutoMovieHumanConicLoft.IFamily = makeTube();
  const part: IAutoMovieViewPart = humanConicLoftPart(family, [...family.knots]);
  const sampled: IAutoMovieViewPart = humanConicLoftSampled(
    { turn, pitch, reliefs: undefined },
    part,
    family.knots,
  );
  return sampled.phases!.length;
}

describe("humanConicLoftSampled", () => {
  test("returns the part untouched without a turn rule", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeTube();
    const part: IAutoMovieViewPart = humanConicLoftPart(family, [...family.knots]);
    const sampled: IAutoMovieViewPart = humanConicLoftSampled(
      { reliefs: undefined },
      part,
      family.knots,
    );
    assert.strictEqual(sampled, part);
  });

  test("spaces a valid multiple-of-eight phase count round the ring", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeTube();
    const part: IAutoMovieViewPart = humanConicLoftPart(family, [...family.knots]);
    const sampled: IAutoMovieViewPart = humanConicLoftSampled(
      { turn: 0.2, pitch: 2, reliefs: undefined },
      part,
      family.knots,
    );
    const phases: number[] = sampled.phases!;
    assert.strictEqual(sampled.samples, phases.length);
    assert.ok(phases.length >= 48);
    assert.strictEqual(phases.length % 8, 0);
    assert.ok(phases[0]! >= 0 && phases.at(-1)! < 2 * Math.PI);
    for (let i = 1; i < phases.length; ++i)
      assert.ok(phases[i]! > phases[i - 1]!, "strictly ascending");
  });

  test("refines the count monotonically as pitch or turn tightens", () => {
    // The density integral grows as the largest distance or turn between
    // neighbouring phases tightens, so the quantized count never shrinks.
    const coarsePitch: number = spacedCount(0.2, 4);
    const finePitch: number = spacedCount(0.2, 1);
    assert.ok(finePitch >= coarsePitch);
    const coarseTurn: number = spacedCount(0.5, 2);
    const fineTurn: number = spacedCount(0.05, 2);
    assert.ok(fineTurn >= coarseTurn);
    // A loose enough pair degenerates to the floor count.
    assert.strictEqual(spacedCount(Math.PI, 1000), 48);
  });

  test("reproduces identical phase arrays deterministically across repeated calls", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeTube();
    const part: IAutoMovieViewPart = humanConicLoftPart(family, [...family.knots]);
    const first: IAutoMovieViewPart = humanConicLoftSampled(
      { turn: 0.1, pitch: 1, reliefs: undefined },
      part,
      family.knots,
    );
    const second: IAutoMovieViewPart = humanConicLoftSampled(
      { turn: 0.1, pitch: 1, reliefs: undefined },
      part,
      family.knots,
    );
    assert.deepEqual(first.phases, second.phases);
    assert.equal(first.samples, second.samples);
  });

  test("omitting turn on humanConicLoftPart preserves geometry outlines identically while skipping phase-turn scans", () => {
    const withTurn: IAutoMovieHumanConicLoft.IFamily = {
      ...makeTube(),
      turn: 0.1,
      pitch: 1,
    };
    const withoutTurn: IAutoMovieHumanConicLoft.IFamily = {
      ...withTurn,
      turn: undefined,
    };
    const partWithTurn: IAutoMovieViewPart = humanConicLoftPart(withTurn, [
      ...withTurn.knots,
    ]);
    const partWithoutTurn: IAutoMovieViewPart = humanConicLoftPart(withoutTurn, [
      ...withoutTurn.knots,
    ]);
    assert.ok(partWithTurn.phases !== undefined);
    assert.equal(partWithoutTurn.phases, undefined);
    assert.deepEqual(partWithoutTurn.stations, partWithTurn.stations);
    assert.deepEqual(partWithoutTurn.front, partWithTurn.front);
    assert.deepEqual(partWithoutTurn.side, partWithTurn.side);
    assert.deepEqual(partWithoutTurn.fullness, partWithTurn.fullness);
    assert.deepEqual(partWithoutTurn.pole, partWithTurn.pole);
    assert.deepEqual(partWithoutTurn.reliefs, partWithTurn.reliefs);
  });
});
