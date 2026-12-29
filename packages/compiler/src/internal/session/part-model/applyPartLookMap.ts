import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMoviePartLayer,
} from "@automovie/interface";

import type { IPartLookEntry } from "./IPartLookEntry";

/**
 * Apply extracted visual look entries onto a realized `IAutoMovieModel` in O(parts),
 * preserving geometry, vertices, rig bindings, and driven look output material slots (#8822).
 */
export function applyPartLookMap(
  model: IAutoMovieModel,
  looks: ReadonlyMap<string, IPartLookEntry>,
): IAutoMovieModel {
  if (looks.size === 0 || model.parts.length === 0) return model;

  const baseMaterialById = new Map<string, IAutoMovieMaterial>();
  for (const mat of model.materials) baseMaterialById.set(mat.id, mat);

  // Track how many parts share each base material id: a material owned exclusively by one
  // part (such as a look-output driven slot) retains its exact id when recoloured in place.
  const materialUseCount = new Map<string, number>();
  for (const part of model.parts) {
    if (part.material !== null) {
      materialUseCount.set(part.material, (materialUseCount.get(part.material) ?? 0) + 1);
    }
  }

  let anyChanged: boolean = false;
  const nextMaterialsById = new Map<string, IAutoMovieMaterial>();
  const nextParts: IAutoMovieModel["parts"][number][] = [];

  for (const part of model.parts) {
    const baseMat = part.material !== null ? baseMaterialById.get(part.material) : undefined;
    const look = looks.get(part.id) ?? (part.name !== null ? looks.get(part.name) : undefined);
    if (!baseMat || !look) {
      if (baseMat && !nextMaterialsById.has(baseMat.id)) {
        nextMaterialsById.set(baseMat.id, baseMat);
      }
      nextParts.push(part);
      continue;
    }

    // Resolve outermost whole-part coat override (if any) on top of base leaf look.
    let color = look.color;
    let opacity = look.opacity;
    let roughness = look.roughness;
    let emissive = look.emissive;
    let decal = look.decal;
    if (look.layers !== undefined) {
      const wholeCoats = look.layers
        .filter(
          (l): l is IAutoMoviePartLayer.ICoat =>
            l.type === "coat" && (l.faces === undefined || l.faces.length === 0),
        )
        .sort((a, b) => a.order - b.order);
      for (const coat of wholeCoats) {
        if (coat.color !== undefined) color = coat.color;
        if (coat.opacity !== undefined) opacity = coat.opacity;
        if (coat.roughness !== undefined) roughness = coat.roughness;
        if (coat.emissive !== undefined) emissive = coat.emissive;
        if (coat.decal === true) decal = true;
      }
    }

    let parsedColor: IAutoMovieColor | undefined;
    if (color !== undefined) {
      try {
        parsedColor = AutoMovieGeometryMath.srgbHexToLinearColor(color);
      } catch {
        parsedColor = undefined;
      }
    }
    const nextBaseColor = parsedColor ?? baseMat.baseColor;
    const nextOpacity = opacity ?? baseMat.opacity;
    const nextRoughness = roughness ?? baseMat.roughness;
    const nextEmissive = emissive !== undefined ? emissive : baseMat.emissive;
    const nextDecal = decal === true ? true : baseMat.decal;

    const changed: boolean =
      nextBaseColor.hex !== baseMat.baseColor.hex ||
      nextOpacity !== baseMat.opacity ||
      nextRoughness !== baseMat.roughness ||
      nextEmissive?.hex !== baseMat.emissive?.hex ||
      nextDecal !== baseMat.decal;

    if (!changed) {
      if (!nextMaterialsById.has(baseMat.id)) {
        nextMaterialsById.set(baseMat.id, baseMat);
      }
      nextParts.push(part);
      continue;
    }

    anyChanged = true;
    const soleOwner: boolean = materialUseCount.get(baseMat.id) === 1;
    const nextId: string = soleOwner
      ? baseMat.id
      : JSON.stringify([
          look.material ?? null,
          color ?? null,
          opacity ?? null,
          roughness ?? null,
          nextEmissive === null
            ? null
            : [nextEmissive.r, nextEmissive.g, nextEmissive.b, nextEmissive.a, nextEmissive.hex],
          nextDecal === true,
        ]);

    if (!nextMaterialsById.has(nextId)) {
      nextMaterialsById.set(nextId, {
        ...baseMat,
        id: nextId,
        baseColor: nextBaseColor,
        opacity: nextOpacity,
        roughness: nextRoughness,
        emissive: nextEmissive,
        ...(nextDecal === true ? { decal: true as const } : {}),
      });
    }
    nextParts.push(
      nextId === part.material ? part : { ...part, material: nextId },
    );
  }

  if (!anyChanged) return model;
  return {
    ...model,
    materials: [...nextMaterialsById.values()],
    parts: nextParts,
  };
}
