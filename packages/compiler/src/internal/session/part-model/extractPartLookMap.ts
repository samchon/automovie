import type {
  IAutoMovieColor,
  IAutoMoviePartLayer,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IPartLookEntry } from "./IPartLookEntry";
import { canProjectLook } from "./canProjectLook";
import type { collectPartCoats } from "./collectPartCoats";
import { partCourseSegment } from "./partCourseSegment";

/**
 * Extract a map of serialized occurrence paths (`JSON.stringify(occPath)`) -> visual
 * look overrides from a bound `IAutoMoviePartUse` tree (including repeated copies,
 * course templates, nested inline assemblies, webs and sector covers) (#8822).
 *
 * Course children are recorded under a `\0course:<useName>` wildcard segment so every
 * course-generated occurrence (`<useName>[<key>]` or `<useName><ordinal>`) matches
 * without re-expanding the course geometry.
 */
export function extractPartLookMap(
  rootId: string,
  root: IAutoMoviePartUse,
  copies?: ReadonlyMap<string, IAutoMoviePartUse>,
  reference?: (
    part: Extract<IAutoMoviePartUse["part"], { type: "reference" }>,
    path: readonly string[],
  ) => readonly (readonly [string, IPartLookEntry])[],
  visitCoats?: ReturnType<typeof collectPartCoats>["visit"],
  outputId: string = rootId,
): Map<string, IPartLookEntry> {
  const looks = new Map<string, IPartLookEntry>();
  type Segment = string | ReturnType<typeof partCourseSegment>;

  const visitUse = (
    use: IAutoMoviePartUse,
    bound: readonly string[],
    path: readonly Segment[] = bound,
    at: readonly string[] = ["root"],
  ): void => {
    const part = use.part;
    if (part === null || part === undefined) return;
    if (use.coats) visitCoats?.(use.coats, path, at);
    if (part.type === "reference") {
      for (const [key, look] of reference?.(part, bound) ?? []) {
        const child = JSON.parse(key) as readonly Segment[];
        looks.set(JSON.stringify([...path, ...child.slice(1)]), look);
      }
      return;
    }
    if (part.type === "leaf") {
      const el = part.element;
      if (!canProjectLook(el, part.layers)) return;
      const material = el.substance?.id ?? el.material;
      const metallic = el.metallic ?? el.substance?.appearance?.metallic;
      const entry: IPartLookEntry = {
        ...(material !== undefined ? { material } : {}),
        ...(el.baseColor !== undefined
          ? { baseColor: el.baseColor as IAutoMovieColor }
          : typeof el.color === "string" ? { color: el.color } : {}),
        ...(typeof el.opacity === "number" ? { opacity: el.opacity } : {}),
        ...(typeof el.roughness === "number" ? { roughness: el.roughness } : {}),
        ...(typeof metallic === "number" ? { metallic } : {}),
        ...(el.emissive !== undefined &&
        typeof el.emissive.r === "number" &&
        typeof el.emissive.g === "number" &&
        typeof el.emissive.b === "number"
          ? { emissive: el.emissive as IAutoMovieColor }
          : {}),
        ...(el.decal === true ? { decal: true as const } : {}),
        ...(el.shape.type === "extrusion" &&
        "paintZones" in el.shape &&
        Array.isArray(el.shape.paintZones) &&
        el.shape.paintZones.length > 0
          ? {
              paintZones: el.shape.paintZones as IPartLookEntry["paintZones"],
            }
          : {}),
        ...(part.layers !== undefined && part.layers.length > 0
          ? { layers: part.layers as readonly IAutoMoviePartLayer[] }
          : {}),
      };
      if (Object.keys(entry).length > 0) {
        looks.set(JSON.stringify(path), entry);
      }
      return;
    }
    if (part.type !== "assembly") return;

    for (const [childKey, childUse] of Object.entries(part.uses)) {
      const place = [...at, "part", "uses", childKey];
      if (childUse.copies !== undefined) {
        for (const copy of childUse.copies) {
          const copySeg = `${childKey}[${copy.key}]`;
          const copyBound = [...bound, copySeg];
          const boundCopy = copies?.get(JSON.stringify(copyBound)) ?? childUse;
          visitUse(boundCopy, copyBound, path === bound ? copyBound : [...path, copySeg], place);
        }
      } else if (childUse.course !== undefined) {
        // The binding belongs to the declared use. Only its emitted occurrences carry keys.
        const template = partCourseSegment(childKey, childUse.course);
        visitUse(childUse, [...bound, childKey], [...path, template], place);
      } else {
        const next = [...bound, childKey];
        visitUse(childUse, next, path === bound ? next : [...path, childKey], place);
      }
    }
    for (const surfaces of [part.webs, part.covers]) {
      if (surfaces === undefined) continue;
      for (const [webKey, web] of Object.entries(surfaces)) {
        if (!canProjectLook(web)) continue;
        const entry: IPartLookEntry = {
          ...(web.material !== undefined ? { material: web.material } : {}),
          ...(typeof web.color === "string" ? { color: web.color } : {}),
          ...(typeof web.opacity === "number" ? { opacity: web.opacity } : {}),
          ...(typeof web.roughness === "number" ? { roughness: web.roughness } : {}),
        };
        if (Object.keys(entry).length > 0) {
          looks.set(JSON.stringify([...path, webKey]), entry);
        }
      }
    }
  };

  visitUse(root, [rootId], outputId === rootId ? undefined : [outputId]);
  return looks;
}
