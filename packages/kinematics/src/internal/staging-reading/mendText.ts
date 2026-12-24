import type { IReadingRemedy } from "./IReadingRemedy";

/**
 * Write a declaration anew with some places changed or left out. What lies on no way to such
 * a place is shared with the old one.
 *
 * All places are those of the old text. Leaving out goes before changing, and a change
 * inside of what is left out has no effect.
 */
export function mendText<Text extends object>(text: Text, remedies: readonly IReadingRemedy[]): Text {
  return rebuild(text, remedies, 0) as Text;
}

function rebuild(value: unknown, remedies: readonly IReadingRemedy[], depth: number): unknown {
  if (Array.isArray(value))
    return value.flatMap((entry: unknown, index: number): readonly unknown[] => {
      const own: readonly IReadingRemedy[] = remedies.filter(({ at }): boolean => at[depth] === index);
      return own.length === 0 ? [entry] : isLeftOut(own, depth + 1) ? [] : [change(entry, own, depth + 1)];
    });
  const fields: Record<string, unknown> = { ...value as Record<string, unknown> };
  for (const name of new Set(remedies.map(({ at }): string => `${at[depth]}`))) {
    const own: readonly IReadingRemedy[] = remedies.filter(({ at }): boolean => at[depth] === name);
    if (isLeftOut(own, depth + 1)) delete fields[name];
    else fields[name] = change(fields[name], own, depth + 1);
  }
  return fields;
}

function change(value: unknown, remedies: readonly IReadingRemedy[], depth: number): unknown {
  const here: IReadingRemedy | undefined = remedies.find(({ at }): boolean => at.length === depth);
  return here === undefined ? rebuild(value, remedies, depth) : here.to;
}

function isLeftOut(remedies: readonly IReadingRemedy[], depth: number): boolean {
  return remedies.some((one: IReadingRemedy): boolean => one.at.length === depth && "to" in one === false);
}
