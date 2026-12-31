/**
 * Take a name, or the first free `name#k` where it is taken, and record it.
 *
 * The next suffix to try is kept for each requested name, so that equal requests do not probe
 * the suffixes of one another again.
 *
 * @param used The names taken so far, each with the first suffix not yet tried for it.
 */
export function allocateId(used: Map<string, number>, preferred: string): string {
  let suffix: number | undefined = used.get(preferred);
  if (suffix === undefined) {
    used.set(preferred, 1);
    return preferred;
  }
  let candidate: string;
  do {
    candidate = `${preferred}#${suffix}`;
    ++suffix;
  } while (used.has(candidate));
  used.set(preferred, suffix);
  used.set(candidate, 1);
  return candidate;
}
