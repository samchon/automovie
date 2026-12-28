import assert from "node:assert/strict";

/** Check the mass of a round thing against that of the true round, kilograms. */
export function assertRoundMass(mass: number, round: number): void {
  assert.ok(
    Math.abs(mass - round) <= 1e-9 * Math.abs(round),
    `${mass} kg for a round of ${round} kg`,
  );
}
