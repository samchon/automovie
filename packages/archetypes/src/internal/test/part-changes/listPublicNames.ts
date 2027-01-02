import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePart, IAutoMoviePartAssembly } from "@automovie/interface";

type Entry =
  | IAutoMoviePartAssembly.IRef
  | IAutoMoviePartAssembly.ICourseRef
  | IAutoMoviePartAssembly.Control;

/**
 * The names that a part publishes under one map, whichever of its choices hold.
 *
 * An entry that names every copy of a use gives one name per copy, where the use states its
 * copies as numbers. When the draw decides a nested course count, paired sites
 * provide the public suffixes to request alongside the statically named ports.
 */
export function listPublicNames(
  source: IAutoMoviePart,
  field: "ports" | "controls",
  sites: readonly string[] = [],
): readonly string[] {
  if (source.type !== "assembly")
    return field === "ports" && source.type !== "import" ? Object.keys(source.ports) : [];
  // readPartProducts collects findings from the actual compilation, including failed counts.
  // Discover names on the same partial assembly so valid siblings can still be posed.
  const part = source.groups?.length || source.forwardGroups?.length
    ? AutoMovieGeometryModel.expandPartGroups(source, () => undefined)
    : source;
  const names: Set<string> = new Set();
  // Each articulated chain publishes a control under the preceding copy's key.
  if (field === "controls")
    for (const { course } of Object.values(part.uses)) {
      const prefix = course?.chain?.control;
      if (!prefix || !course) continue;
      if (course.keys) {
        for (const key of course.keys.slice(0, -1)) names.add(prefix + key);
      } else {
        const { first = 0, count } = course;
        if (typeof first !== "number" || typeof count !== "number" ||
          !Number.isInteger(count) || count > 0xffff_ffff) continue;
        for (let i = 1; i < count; ++i) names.add(prefix + (first + i - 1));
      }
    }
  for (const row of [part, ...(part.variants ?? [])]) {
    const entries: Readonly<Record<string, Entry>> = row[field] ?? {};
    for (const [name, ref] of Object.entries(entries)) {
      if ("use" in ref) {
        const target = part.uses[ref.use];
        if (target?.copies !== undefined && target.copies.length === 0) continue;
      }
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
      if (keys.length === 0 && use.part.type !== "reference") {
        const paired = field === "ports" ? row.sites?.[name] : undefined;
        const resolved = paired && "each" in paired && paired.each === "copy" &&
          paired.use === ref.use && paired.name === ref.name
          ? sites.filter((id) => id.startsWith(name) && /^\d+$/.test(id.slice(name.length)))
          : [];
        for (const id of resolved) names.add(id);
        for (const inner of listPublicNames(use.part, field)) {
          if (resolved.length && inner === ref.name) continue;
          if (inner.startsWith(ref.name)) names.add(`${name}${inner.slice(ref.name.length)}`);
        }
      }
    }
  }
  return [...names];
}
