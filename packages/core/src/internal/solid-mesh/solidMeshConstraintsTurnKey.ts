export function solidMeshConstraintsTurnKey(
  a: number,
  b: number,
  turn: number,
): string {
  return a < b || (a === b && turn > 0)
    ? `${a}/${b}/${turn}`
    : `${b}/${a}/${-turn}`;
}
