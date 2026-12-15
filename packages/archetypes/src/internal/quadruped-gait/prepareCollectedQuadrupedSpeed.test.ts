import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { HORSE_STANCE } from "../quadruped-anatomy/HORSE_STANCE";
import { prepareCollectedQuadrupedSpeed } from "./prepareCollectedQuadrupedSpeed";

function gait(low: number, high: number): AutoMovieArchetypeQuadrupedGait.IGait {
  return {
    rows: [
      { speed: low, stride: 1, deviation: 0, stance: 0.5 },
      { speed: high, stride: 1, deviation: 0, stance: 0.5 },
    ],
    phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.5, rightHind: 0 },
    bob: 0,
    nod: { range: 0, timing: "support" },
    fold: { fore: 0, hind: 0 },
    lift: { fore: 0, hind: 0 },
  };
}

/** A trot to 4 m/s and a piaffe collected out of it, to 1 m/s. */
const SPECIES: AutoMovieArchetypeQuadruped.ISpecies = {
  archetype: "analytic",
  stance: HORSE_STANCE,
  foot: "hoof",
  nodding: [],
  table: {
    limbs: [],
    order: ["trot"],
    explicit: ["piaffe"],
    collected: { piaffe: "trot" },
    gaits: { trot: gait(1, 4), piaffe: gait(0.25, 1) },
    reference: 1,
    hysteresis: 0,
    follow: { fore: 0, hind: 0 },
  },
};

describe("prepareCollectedQuadrupedSpeed", (): void => {
  test("caps a speed above the collected gait but inside its parent at the collected maximum", (): void => {
    const cap: (speed: number) => number = prepareCollectedQuadrupedSpeed(SPECIES, "piaffe", 1);
    assert.equal(cap(2.5), 1);
    assert.equal(cap(4), 1);
  });

  test("passes speeds inside the collected range or beyond the parent unchanged", (): void => {
    const cap: (speed: number) => number = prepareCollectedQuadrupedSpeed(SPECIES, "piaffe", 1);
    for (const speed of [0.5, 1, 4.5]) assert.equal(cap(speed), speed);
  });

  test("scales both ranges with the withers", (): void => {
    // At four times the reference both ranges double: piaffe to 2, trot to 8.
    const cap: (speed: number) => number = prepareCollectedQuadrupedSpeed(SPECIES, "piaffe", 4);
    assert.equal(cap(5), 2);
    assert.equal(cap(9), 9);
  });

  // Work-count guard: both ranges are read from the table while preparing,
  // and capping repeated, reversed and interleaved speeds of two heights
  // reads the table no more.
  test("reads the gait table only while preparing and caps by each height's own ranges", (): void => {
    let reads: number = 0;
    const counted: AutoMovieArchetypeQuadruped.ISpecies = {
      ...SPECIES,
      get table(): AutoMovieArchetypeQuadruped.ISpecies["table"] {
        ++reads;
        return SPECIES.table;
      },
    };
    const low: (speed: number) => number = prepareCollectedQuadrupedSpeed(counted, "piaffe", 1);
    const high: (speed: number) => number = prepareCollectedQuadrupedSpeed(counted, "piaffe", 4);
    const prepared: number = reads;
    assert.ok(prepared > 0);
    // Withers w scales both ranges by sqrt(w): piaffe to sqrt(w), trot to 4 sqrt(w).
    const capped = (speed: number, withers: number): number => {
      const scale: number = Math.sqrt(withers);
      return speed > scale && speed <= 4 * scale ? scale : speed;
    };
    const speeds: readonly number[] = [2.5, 0.5, 9, 4, 1, 5, 8, 8.5, 2];
    for (const speed of [...speeds, ...[...speeds].reverse()]) {
      assert.equal(low(speed), capped(speed, 1), `${speed} at 1 m`);
      assert.equal(high(speed), capped(speed, 4), `${speed} at 4 m`);
    }
    assert.equal(reads, prepared);
  });

  test("passes every speed of an uncollected gait unchanged", (): void => {
    const cap: (speed: number) => number = prepareCollectedQuadrupedSpeed(SPECIES, "trot", 1);
    for (const speed of [0.5, 2.5, 9]) assert.equal(cap(speed), speed);
  });
});
