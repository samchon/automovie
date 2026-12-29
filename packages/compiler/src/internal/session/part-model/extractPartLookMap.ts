import type {
  IAutoMovieColor,
  IAutoMoviePartLayer,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IPartLookEntry } from "./IPartLookEntry";

/**
 * Extract a flat map of compiled part-id -> visual look overrides from a bound `IAutoMoviePartUse`
 * tree (including repeated copies and nested inline assemblies) (#8822).
 */
export function extractPartLookMap(
  rootId: string,
  root: IAutoMoviePartUse,
  copies?: ReadonlyMap<string, IAutoMoviePartUse>,
): ReadonlyMap<string, IPartLookEntry> {
  const looks = new Map<string, IPartLookEntry>();

  const visitUse = (use: IAutoMoviePartUse, path: readonly string[]): void => {
    const part = use.part;
    if (part.type === "reference") return;
    if (part.type === "leaf") {
      const el = part.element;
      const entry: IPartLookEntry = {
        ...(el.material !== undefined ? { material: el.material } : {}),
        ...(typeof el.color === "string" ? { color: el.color } : {}),
        ...(typeof el.opacity === "number" ? { opacity: el.opacity } : {}),
        ...(typeof el.roughness === "number" ? { roughness: el.roughness } : {}),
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
        const key: string = path.length === 1 ? path[0]! : path.slice(1).join(":");
        looks.set(key, entry);
      }
      return;
    }
    if (part.type !== "assembly") return;

    for (const [childKey, childUse] of Object.entries(part.uses)) {
      if (childUse.copies !== undefined) {
        for (const copy of childUse.copies) {
          const copySeg = `${childKey}[${copy.key}]`;
          const copyPath = [...path, copySeg];
          const boundCopy = copies?.get(JSON.stringify(copyPath)) ?? childUse;
          visitUse(boundCopy, copyPath);
        }
      } else {
        visitUse(childUse, [...path, childKey]);
      }
    }
    if (part.webs !== undefined) {
      for (const [webKey, web] of Object.entries(part.webs)) {
        const entry: IPartLookEntry = {
          ...(web.material !== undefined ? { material: web.material } : {}),
          ...(typeof web.color === "string" ? { color: web.color } : {}),
          ...(typeof web.opacity === "number" ? { opacity: web.opacity } : {}),
          ...(typeof web.roughness === "number" ? { roughness: web.roughness } : {}),
        };
        if (Object.keys(entry).length > 0) {
          const key: string =
            path.length === 1 ? webKey : `${path.slice(1).join(":")}:${webKey}`;
          looks.set(key, entry);
        }
      }
    }
  };

  visitUse(root, [rootId]);
  return looks;
}
