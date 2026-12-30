/**
 * Inward reach past the plane that parts the thighs, in millimetres.
 * The fold and its tangent share a surveyed innermost bearing. Away
 * from them the adductor may bring a different part of the arc in.
 */
export function measureHumanThighWall(
  distance: (turn: number) => number, inmost: number, free: boolean,
): number {
  const first = distance(0);
  let previous = first;
  let past = first;
  let peak = 0;
  let before = first;
  let after = first;
  for (let turn = 15; turn < 360; turn += 15) {
    const value = distance(turn);
    if (value > past) {
      peak = turn;
      before = previous;
      past = value;
    } else if (turn === peak + 15) after = value;
    previous = value;
  }
  if (peak === 0) before = previous;
  if (peak === 345) after = first;
  let most = Math.max(0, past);
  if (inmost % 15 !== 0) most = Math.max(most, distance(inmost));
  if (!free) return most;
  // A shallow crossing can lie entirely between two clear samples.
  // Use the quadratic only to choose a witness. Its predicted height
  // must never move the skin without a measurement there.
  const curvature = (past - before) + (past - after);
  if (curvature > 0 && after !== before) {
    const offset = (after - before) / (2 * curvature);
    if (past + (after - before) * offset / 4 > most) {
      const vertex = (peak + 15 * offset + 360) % 360;
      if (vertex !== inmost && vertex !== peak) most = Math.max(most, distance(vertex));
    }
  }
  return most;
}
