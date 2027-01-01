import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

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
  remedies: readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[],
): Text {
  return rebuild(text, remedies, 0) as Text;
}

function rebuild(
  value: unknown,
  remedies: readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[],
  depth: number,
): unknown {
  let isArray: boolean = Array.isArray(value);
  if (isArray === false && value === undefined) {
    for (let i: number = 0; i < remedies.length; ++i)
      if (typeof remedies[i]!.at[depth] === "number") {
        isArray = true;
        break;
      }
  }
  if (isArray) {
    const entries: readonly unknown[] = (value as readonly unknown[] | undefined) ?? [];
    const byIndex: Map<number, AutoMovieGeometryRigReadingOperations.IReadingRemedy[]> = new Map<number, AutoMovieGeometryRigReadingOperations.IReadingRemedy[]>();
    let last: number = entries.length - 1;
    for (let i: number = 0; i < remedies.length; ++i) {
      const remedy: AutoMovieGeometryRigReadingOperations.IReadingRemedy = remedies[i]!;
      const index: number = remedy.at[depth] as number;
      if (index > last) last = index;
      let group: AutoMovieGeometryRigReadingOperations.IReadingRemedy[] | undefined = byIndex.get(index);
      if (group === undefined) {
        group = [remedy];
        byIndex.set(index, group);
      } else {
        group.push(remedy);
      }
    }
    const next: unknown[] = [];
    let changed: boolean = false;
    for (let index: number = 0; index <= last; ++index) {
      const own: readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[] | undefined = byIndex.get(index);
      if (own === undefined) {
        if (index < entries.length) next.push(entries[index]);
      } else if (isLeftOut(own, depth + 1) === false) {
        const entry: unknown = change(entries[index], own, depth + 1);
        if (!Object.is(entry, entries[index])) changed = true;
        next.push(entry);
      } else if (index < entries.length) changed = true;
    }
    if (!changed && next.length === entries.length)
      return value;
    return next;
  }
  const original: Readonly<Record<string, unknown>> = value === undefined
    ? {}
    : value as Record<string, unknown>;
  const fields: Record<string, unknown> = { ...original };
  const byName: Map<string, AutoMovieGeometryRigReadingOperations.IReadingRemedy[]> = new Map<string, AutoMovieGeometryRigReadingOperations.IReadingRemedy[]>();
  for (let i: number = 0; i < remedies.length; ++i) {
    const remedy: AutoMovieGeometryRigReadingOperations.IReadingRemedy = remedies[i]!;
    const name: string = `${remedy.at[depth]}`;
    let group: AutoMovieGeometryRigReadingOperations.IReadingRemedy[] | undefined = byName.get(name);
    if (group === undefined) {
      group = [remedy];
      byName.set(name, group);
    } else {
      group.push(remedy);
    }
  }
  let changed: boolean = false;
  for (const [name, own] of byName) {
    if (isLeftOut(own, depth + 1)) {
      if (Object.hasOwn(fields, name)) {
        delete fields[name];
        changed = true;
      }
    } else {
      const present = Object.hasOwn(fields, name);
      const previous: unknown = present ? fields[name] : undefined;
      const next: unknown = change(previous, own, depth + 1);
      if (!Object.is(next, previous) || (!present && own.some((one) => one.at.length === depth + 1 && "to" in one))) {
        Object.defineProperty(fields, name, { value: next, enumerable: true, writable: true, configurable: true });
        changed = true;
      }
    }
  }
  return changed ? fields : value;
}

function change(
  value: unknown,
  remedies: readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[],
  depth: number,
): unknown {
  const here: AutoMovieGeometryRigReadingOperations.IReadingRemedy | undefined = remedies.find(
    ({ at }): boolean => at.length === depth,
  );
  return here === undefined ? rebuild(value, remedies, depth) : here.to;
}

function isLeftOut(
  remedies: readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[],
  depth: number,
): boolean {
  return remedies.some(
    (one: AutoMovieGeometryRigReadingOperations.IReadingRemedy): boolean => one.at.length === depth && "to" in one === false,
  );
}
