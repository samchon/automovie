import type { IAutoMoviePart, IAutoMoviePartAssembly } from "@automovie/interface";

type Entry =
  | IAutoMoviePartAssembly.IRef
  | IAutoMoviePartAssembly.ICourseRef
  | IAutoMoviePartAssembly.Control;

/**
 * The names that a part publishes under one map, whichever of its choices hold.
 *
 * An entry that names every copy of a use gives one name per copy, where the use states its
 * copies as numbers. The copies that only the draw decides are left out.
 */
export function listPublicNames(
  part: IAutoMoviePart,
  field: "ports" | "controls",
): readonly string[] {
  if (part.type !== "assembly")
    return field === "ports" && part.type !== "import" ? Object.keys(part.ports) : [];
  const names: Set<string> = new Set();
  for (const row of [part, ...(part.variants ?? [])]) {
    const entries: Readonly<Record<string, Entry>> = row[field] ?? {};
    for (const [name, ref] of Object.entries(entries)) {
      if (!("each" in ref) || ref.each !== "copy") {
        names.add(name);
        continue;
      }
      const use = part.uses[ref.use];
      if (use === undefined) continue;
      const { copies, course } = use;
      const count: unknown = course?.count;
      const first: unknown = course?.first ?? 0;
      const keys: readonly unknown[] =
        copies?.map(({ key }) => key) ??
        course?.keys ??
        (typeof count === "number" && typeof first === "number"
          ? Array.from({ length: count }, (_, i) => first + i)
          : []);
      for (const key of keys) names.add(`${name}${String(key)}`);
      if (keys.length === 0 && use.part.type !== "reference")
        for (const inner of listPublicNames(use.part, field))
          if (inner.startsWith(ref.name)) names.add(`${name}${inner.slice(ref.name.length)}`);
    }
  }
  return [...names];
}
