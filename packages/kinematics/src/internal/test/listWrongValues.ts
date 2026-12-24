/** Fields and numbers of lists that lead to a value in a declaration. */
type Path = readonly (string | number)[];

/** A declaration in which one value is wrong. */
interface IWrong<Declared> {
  /** The place of the wrong value. */
  readonly path: Path;

  /** The declaration with it. */
  readonly wrong: Declared;
}

/**
 * Write a declaration again and again, each time with another one of its numbers or names
 * wrong. Numbers in typed arrays stay.
 *
 * @param skipped Fields that are left alone with all that lies in them, such as the tag of a union.
 */
export function listWrongValues<Declared extends object>(sound: Declared, skipped: (path: Path) => boolean): readonly IWrong<Declared>[] {
  return leavesOf(sound, [], skipped).map(([path, value]): IWrong<Declared> => ({ path, wrong: put(sound, path, typeof value === "number" ? -7 : "nowhere") as Declared }));
}

function leavesOf(value: unknown, path: Path, skipped: (path: Path) => boolean): readonly (readonly [Path, unknown])[] {
  if (typeof value === "number" || typeof value === "string") return [[path, value]];
  if (typeof value !== "object" || value === null || ArrayBuffer.isView(value)) return [];
  const entries: readonly (readonly [string | number, unknown])[] = Array.isArray(value) ? value.map((one: unknown, index) => [index, one] as const) : Object.entries(value);
  return entries.flatMap(([key, inner]) => (skipped([...path, key]) ? [] : leavesOf(inner, [...path, key], skipped)));
}

function put(value: unknown, [first, ...rest]: Path, wrong: unknown): unknown {
  if (first === undefined) return wrong;
  if (Array.isArray(value)) return value.map((one: unknown, index) => (index === first ? put(one, rest, wrong) : one));
  return { ...value as object, [first]: put((value as Readonly<Record<string, unknown>>)[first], rest, wrong) };
}
