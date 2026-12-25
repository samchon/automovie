import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";

/**
 * Write a declaration anew with some places changed or left out. What lies on no way to such
 * a place is shared with the old one.
 *
 * All places are those of the old text. Leaving out goes before changing, and a change
 * inside of what is left out has no effect. A list that is not there counts as an empty one
 * when an entry is added to it.
 */
export function mendText<Text extends object>(
  text: Text,
  remedies: readonly Reading.IReadingRemedy[],
): Text {
  return rebuild(text, remedies, 0) as Text;
}

function rebuild(
  value: unknown,
  remedies: readonly Reading.IReadingRemedy[],
  depth: number,
): unknown {
  if (
    Array.isArray(value) ||
    (value === undefined &&
    remedies.some((
    { at },
  ): boolean => typeof at[depth] === "number"))
  ) {
    const entries: readonly unknown[] = value as readonly unknown[] ?? [];
    const last: number = Math.max(
      entries.length - 1,
      ...remedies.map(({ at }): number => at[depth] as number),
    );
    return Array.from({ length: last + 1 }, (
      _,
      index: number,
    ): readonly unknown[] => {
      const own: readonly Reading.IReadingRemedy[] = remedies.filter((
        { at },
      ): boolean => at[depth] === index);
      if (own.length === 0) return entries.slice(index, index + 1);
      return isLeftOut(own, depth + 1) ? [] : [change(entries[index], own, depth + 1)];
    }).flat(1);
  }
  const fields: Record<string, unknown> = {
    ...value as Record<string, unknown>,
  };
  for (const name of new Set(
    remedies.map(({ at }): string => `${at[depth]}`),
  )) {
    const own: readonly Reading.IReadingRemedy[] = remedies.filter(
      ({ at }): boolean => at[depth] === name,
    );
    if (isLeftOut(own, depth + 1)) delete fields[name];
    else fields[name] = change(fields[name], own, depth + 1);
  }
  return fields;
}

function change(
  value: unknown,
  remedies: readonly Reading.IReadingRemedy[],
  depth: number,
): unknown {
  const here: Reading.IReadingRemedy | undefined = remedies.find(
    ({ at }): boolean => at.length === depth,
  );
  return here === undefined ? rebuild(value, remedies, depth) : here.to;
}

function isLeftOut(
  remedies: readonly Reading.IReadingRemedy[],
  depth: number,
): boolean {
  return remedies.some(
    (one: Reading.IReadingRemedy): boolean => one.at.length === depth && "to" in one === false,
  );
}
