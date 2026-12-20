// Salsa 72657530fc98 src/function/backdate.rs:15–56, tests/durability.rs:25–51.
export function backdate(
  previous: number,
  changed: number,
  oldDurability: number,
  durability: number,
): number {
  if (durability < oldDurability) return changed;
  if (previous > changed) throw new Error("Backdate violation: an input was not tracked");
  return previous;
}
