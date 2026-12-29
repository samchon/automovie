export function matchesAnyState(
  states: readonly Readonly<Record<string, string>>[],
  active: Readonly<Record<string, string>>,
): boolean {
  return states.some((candidate) =>
    Object.entries(candidate).every(([axis, val]) => active[axis] === val),
  );
}
