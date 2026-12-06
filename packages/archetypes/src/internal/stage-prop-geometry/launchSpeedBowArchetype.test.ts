import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";
import { BOW_KOOI } from "./BOW_KOOI";
import { launchSpeedBowArchetype } from "./launchSpeedBowArchetype";

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12 * Math.max(1, Math.abs(expected)), `${label}: ${actual}, ${expected} expected`);
}

function recurve() {
  const bow = AutoMovieArchetypeBow.create({ kind: "recurve" });
  const draw: number | undefined = bow.dimensions.draw;
  const stroke: number | undefined = bow.affordance("string").travel;
  assert(draw !== undefined && stroke !== undefined, "a recurve reads its draw weight and stroke");
  return { bow, draw, stroke };
}

/** Kooi's virtual mass: the arrow-equivalent mass the limbs and string carry at the efficiency. */
const VIRTUAL: number = (BOW_KOOI.arrow * (1 - BOW_KOOI.efficiency)) / BOW_KOOI.efficiency;

describe("launchSpeedBowArchetype", (): void => {
  test("gives a full draw's speed from the stored energy shared with the virtual mass", (): void => {
    const { bow, draw, stroke } = recurve();
    // Stored energy q·F·s; ½(m + m_v)v² = q·F·s.
    for (const mass of [0.018, 0.025, 0.03])
      near(launchSpeedBowArchetype(bow, mass, stroke), Math.sqrt((2 * BOW_KOOI.recurve * draw * stroke) / (mass + VIRTUAL)), `${mass} kg`);
  });

  test("scales a partial draw's speed as the travel share to the power 1/(2q)", (): void => {
    const { bow, stroke } = recurve();
    const full: number = launchSpeedBowArchetype(bow, 0.02, stroke);
    for (const share of [0.25, 0.5, 0.9])
      near(launchSpeedBowArchetype(bow, 0.02, share * stroke), full * share ** (1 / (2 * BOW_KOOI.recurve)), `share ${share}`);
  });

  test("leaves an arrow at rest from the brace", (): void => {
    const { bow } = recurve();
    assert.equal(launchSpeedBowArchetype(bow, 0.02, 0), 0);
  });

  test("refuses a massless arrow and a travel outside the stroke", (): void => {
    const { bow, stroke } = recurve();
    for (const [mass, travel, axis] of [
      [0, stroke, "mass"],
      [-0.01, stroke, "mass"],
      [0.02, -1e-3, "travel"],
      [0.02, stroke + 1e-3, "travel"],
    ] satisfies [number, number, "mass" | "travel"][])
      assert.throws(
        (): number => launchSpeedBowArchetype(bow, mass, travel),
        (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.axis === axis,
        `${axis} ${mass} ${travel}`,
      );
  });
});
