import assert from "node:assert/strict";

/**
 * Check the mass of a round thing against that of the true round, kilograms.
 *
 * The engine weighs what it draws, a round of equal sides that turn twenty degrees at most
 * and whose count is a multiple of four. The least count, twenty, keeps
 * `sin(18 deg) / (pi / 10)` of the round, and none has more than all of it.
 */
export function assertRoundMass(mass: number, round: number): void {
  const least: number = Math.sin(Math.PI / 10) / (Math.PI / 10);
  assert.ok(
    mass >= round * (least - 1e-9) && mass <= round * (1 + 1e-9),
    `${mass} kg for a round of ${round} kg`,
  );
}
