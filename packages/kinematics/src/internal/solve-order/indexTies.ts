/** Number the laws that can join open freedoms, in the order stated by the rig. */
export function indexTies(
  ties: readonly { readonly unknowns: Int32Array | readonly number[] }[],
): ReadonlyMap<number, readonly number[]> {
  const incident = new Map<number, number[]>();
  for (const [index, { unknowns }] of ties.entries()) {
    if (unknowns.length < 2) continue;
    for (const unknown of unknowns) {
      const rows = incident.get(unknown);
      if (rows === undefined) incident.set(unknown, [index]);
      else rows.push(index);
    }
  }
  return incident;
}
