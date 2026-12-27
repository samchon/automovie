/**
 * List the bodies that a blow reaches at one second.
 *
 * What strikes a body goes on through every contact and hold of that second. It reaches the joints of a
 * body that stands fixed, and nothing behind it. A contact that only begins or ends strikes nothing: its
 * own two bodies may change their speed there, and a third one that holds one of them goes on as it did.
 *
 * @param struck The bodies that something strikes.
 * @param joined The bodies at both ends of each relation that holds then.
 * @param isFixed Whether a body stands fixed.
 */
export function joltedBodies(
  struck: Iterable<number>,
  joined: readonly (readonly number[])[],
  isFixed: (body: number) => boolean,
): ReadonlySet<number> {
  const reached: Set<number> = new Set(struck);
  // A set is read on while it grows, so all that hangs together is reached.
  for (const body of reached)
    if (!isFixed(body))
      for (const ends of joined)
        if (ends.includes(body)) for (const other of ends) reached.add(other);
  return reached;
}
