/**
 * Name parts that were drawn in the mirror as those of the right side: each name
 * ends in `.right`.
 */
export function nameHumanRightParts<T>(
  parts: Readonly<Record<string, T>>,
): Readonly<Record<string, T>> {
  return Object.fromEntries(
    Object.entries(parts).map(([name, part]) => [`${name}.right`, part]),
  );
}
