/**
 * List the bodies that a blow reaches at one second.
 *
 * What strikes a body goes on through every contact and hold of that second. A body without a moving
 * root or a moving joint takes the blow without passing it on. A contact that only begins or ends strikes nothing: its
 * own two bodies may change their speed there, and a third one that holds one of them goes on as it did.
 *
 * @param struck The bodies that something strikes.
 * @param joined The bodies at both ends of each relation that holds then.
 * @param stops Whether a body stops the blow.
 */
export function joltedBodies(
  struck: Iterable<number>,
  joined: readonly (readonly number[])[],
  stops: (body: number) => boolean,
): ReadonlySet<number> {
  const reached = new Set(struck);
  if (reached.size === 0) return reached;
  const edges = new Map<number, (readonly number[])[]>();
  for (const ends of joined)
    for (const body of ends) {
      const group = edges.get(body);
      if (group) group.push(ends);
      else edges.set(body, [ends]);
    }
  // Set iteration includes the bodies added while following a join.
  for (const body of reached) {
    const neighbors = edges.get(body);
    if (neighbors === undefined || stops(body)) continue;
    for (const ends of neighbors) for (const other of ends) reached.add(other);
  }
  return reached;
}
