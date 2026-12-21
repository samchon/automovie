// Salsa 72657530fc98 src/function/backdate.rs:15–56, tests/durability.rs:25–51.
export function backdate(
  previous: number,
  changed: number,
): number {
  if (previous > changed) throw new Error("Backdate violation: an input was not tracked");
  return previous;
}
