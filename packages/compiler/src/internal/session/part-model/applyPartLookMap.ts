import {
  AutoMovieGeometryMath,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  AutoMovieTextureBinding,
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMoviePartLayer,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import { equalValues } from "../../records/equalValues";
import type { IPartLookEntry } from "./IPartLookEntry";
import { indexPartCourses } from "./indexPartCourses";

/**
 * Apply extracted visual look entries onto a realized `IAutoMovieModel` in O(parts),
 * matching every part through `compiled.occurrences` and `compiled.drawingGroups`
 * (covering multi-piece cells, mirrors, copies, courses, references, paint zones,
 * named-face coats, metric image textures, and clipped UV bands) while preserving
 * geometry, vertices, rig bindings, and driven material output slots (#8822).
 */
export function applyPartLookMap(
  model: IAutoMovieModel,
  looks: ReadonlyMap<string, IPartLookEntry>,
  compiled?: Pick<IAutoMovieGeometryPartCompiled, "occurrences" | "drawingGroups" | "webs">,
  embedded: boolean = false,
): IAutoMovieModel {
  const sourceGroups = compiled?.drawingGroups;
  const hasGroups: boolean = sourceGroups !== undefined && sourceGroups.length > 0;
  if ((looks.size === 0 && !hasGroups) || model.parts.length === 0) return model;

  const baseMaterialById = new Map<string, IAutoMovieMaterial>();
  for (const mat of model.materials) baseMaterialById.set(mat.id, mat);

  // Track how many parts share each base material id: a material owned exclusively by one
  // part (such as a look-output driven slot) retains its exact id when recoloured in place.
  const materialUseCount = new Map<string, number>();
  const driven = new Set<string>();
  if (embedded)
    for (const { to } of model.outputs ?? [])
      if (to.type === "material") driven.add(to.material);
  for (const part of model.parts) {
    if (part.material !== null) {
      materialUseCount.set(part.material, (materialUseCount.get(part.material) ?? 0) + 1);
    }
  }

  // Index compiled provenance: partId -> occurrence path and partId -> drawingGroup.
  const occPathByPartId = new Map<string, readonly string[]>();
  if (compiled !== undefined) {
    for (const occ of compiled.occurrences) {
      for (const pid of occ.partIds) {
        occPathByPartId.set(pid, occ.path);
      }
    }
  }
  const groupByPartId = new Map<string, IAutoMovieModel.IDrawingGroup>();
  if (sourceGroups !== undefined) {
    for (const grp of sourceGroups) {
      groupByPartId.set(grp.partId, grp);
      if (!occPathByPartId.has(grp.partId)) {
        occPathByPartId.set(grp.partId, grp.occurrence);
      }
    }
  }

  const courseLook = indexPartCourses(looks.keys(), "look");
  type Zone = NonNullable<IPartLookEntry["paintZones"]>[number];
  let zones: Map<readonly Zone[], ReadonlyMap<string, Zone>> | undefined;
  const zoneOf = (list: readonly Zone[], id: string): Zone | undefined => {
    if (list.length <= 1) return list[0]?.id === id ? list[0] : undefined;
    let index = zones?.get(list);
    if (index === undefined) {
      const byId = new Map<string, Zone>();
      for (const zone of list) {
        const key = zone.id;
        if (!byId.has(key)) byId.set(key, zone);
      }
      zones ??= new Map();
      zones.set(list, byId);
      index = byId;
    }
    return index.get(id);
  };

  const resolveLook = (
    partId: string,
    partName: string | null,
  ): IPartLookEntry | undefined => {
    const occPath = occPathByPartId.get(partId);
    if (occPath !== undefined) {
      const entry = courseLook(looks, occPath);
      if (entry !== undefined) return entry;
    }
    // Web parts or fallback without compiled occurrences: try direct key or suffix match.
    const byId = looks.get(partId);
    if (byId !== undefined) return byId;
    if (partName !== null) {
      const byName = looks.get(partName);
      if (byName !== undefined) return byName;
      const byRootName = looks.get(JSON.stringify([model.id, partName]));
      if (byRootName !== undefined) return byRootName;
    }
    const byRootId = looks.get(JSON.stringify([model.id, partId]));
    if (byRootId !== undefined) return byRootId;
    return undefined;
  };

  let anyChanged: boolean = false;
  const nextMaterialsById = new Map<string, IAutoMovieMaterial>();
  const nextParts: IAutoMovieModel["parts"][number][] = [];
  const updatedGroupByPartId = new Map<string, IAutoMovieModel.IDrawingGroup>();
  const synthesizedGroups: IAutoMovieModel.IDrawingGroup[] = [];

  for (const part of model.parts) {
    const baseMat = part.material !== null ? baseMaterialById.get(part.material) : undefined;
    const look = resolveLook(part.id, part.name);
    const grp = groupByPartId.get(part.id);

    if (!look) {
      if (baseMat && !nextMaterialsById.has(baseMat.id)) {
        nextMaterialsById.set(baseMat.id, baseMat);
      }
      nextParts.push(part);
      if (grp !== undefined) updatedGroupByPartId.set(part.id, grp);
      continue;
    }

    let color: string | undefined = look.baseColor ? undefined : look.color;
    let opacity: number | undefined = look.opacity;
    let roughness: number | undefined = look.roughness;
    let emissive: IAutoMovieColor | undefined = look.emissive;
    let decal: true | undefined = look.decal;
    let image: IAutoMoviePartLayer.IImage | undefined;
    let materialTag: string | undefined = look.material;

    // 1. Apply whole-part layers (coats and covers without `faces`) in ascending `order`.
    if (look.layers !== undefined) {
      const wholeLayers = look.layers
        .filter((l) => l.faces === undefined || l.faces.length === 0)
        .sort((a, b) => a.order - b.order);
      for (const layer of wholeLayers) {
        if (layer.color !== undefined) color = layer.color;
        if (layer.opacity !== undefined) opacity = layer.opacity;
        if (layer.roughness !== undefined) roughness = layer.roughness;
        if (layer.emissive !== undefined) emissive = layer.emissive;
        if (layer.type === "coat" && layer.decal === true) decal = true;
        if (layer.type === "coat" && layer.material !== undefined) materialTag = layer.material;
        if (layer.image !== undefined) image = layer.image;
      }
    }

    // 2. Apply keyed extrusion paint-zone override when this part chunk belongs to a zone.
    if (grp?.zoneId !== undefined && look.paintZones !== undefined) {
      const zone = zoneOf(look.paintZones, grp.zoneId);
      if (zone !== undefined) {
        if (zone.color !== undefined) color = zone.color;
        if (zone.material !== undefined) materialTag = zone.material;
      }
    }

    // 3. Apply face-targeted layers (`layer.faces` containing `grp.face`) in ascending `order`.
    if (grp?.face !== null && grp?.face !== undefined && look.layers !== undefined) {
      const faceLayers = look.layers
        .filter((l) => l.faces !== undefined && l.faces.includes(grp.face!))
        .sort((a, b) => a.order - b.order);
      for (const layer of faceLayers) {
        if (layer.color !== undefined) color = layer.color;
        if (layer.opacity !== undefined) opacity = layer.opacity;
        if (layer.roughness !== undefined) roughness = layer.roughness;
        if (layer.emissive !== undefined) emissive = layer.emissive;
        if (layer.type === "coat" && layer.decal === true) decal = true;
        if (layer.type === "coat" && layer.material !== undefined) materialTag = layer.material;
        if (layer.image !== undefined) image = layer.image;
      }
    }

    // Occurrence overrides are outermost, including on named faces and paint zones.
    color = look.coat?.color ?? color;
    opacity = look.coat?.opacity ?? opacity;
    roughness = look.coat?.roughness ?? roughness;
    const metallic = look.coat?.metallic ?? look.metallic;
    const nextBand: readonly [number, number] | undefined =
      image?.band ?? grp?.band;

    const effectiveBase: IAutoMovieMaterial | undefined =
      baseMat ??
      (color !== undefined ||
      look.baseColor !== undefined ||
      opacity !== undefined ||
      metallic !== undefined ||
      roughness !== undefined ||
      emissive !== undefined ||
      decal === true ||
      image !== undefined
        ? {
            id: part.id,
            name: part.name ?? part.id,
            baseColor: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: "#808080" },
            metallic: 0,
            roughness: 0.5,
            emissive: null,
            opacity: 1,
            baseColorTexture: null,
          }
        : undefined);

    if (!effectiveBase) {
      nextParts.push(part);
      if (grp !== undefined) updatedGroupByPartId.set(part.id, grp);
      continue;
    }

    let parsedColor: IAutoMovieColor | undefined;
    if (color !== undefined) {
      try {
        parsedColor = AutoMovieGeometryMath.srgbHexToLinearColor(color);
      } catch {
        parsedColor = undefined;
      }
    }

    const nextBaseColor: IAutoMovieColor = parsedColor ?? look.baseColor ?? effectiveBase.baseColor;
    const nextOpacity: number = opacity ?? effectiveBase.opacity;
    const nextRoughness: number = roughness ?? effectiveBase.roughness;
    const nextMetallic: number = metallic ?? effectiveBase.metallic;
    const nextEmissive: IAutoMovieColor | null =
      emissive !== undefined ? emissive : effectiveBase.emissive;
    const nextDecal: boolean | undefined =
      decal === true ? true : effectiveBase.decal;
    const nextTexture: AutoMovieTextureBinding | null =
      image !== undefined
        ? buildMetricTexture(image)
        : (effectiveBase.baseColorTexture ?? null);

    const changed: boolean =
      baseMat === undefined ||
      !Object.is(nextBaseColor.r, effectiveBase.baseColor.r) ||
      !Object.is(nextBaseColor.g, effectiveBase.baseColor.g) ||
      !Object.is(nextBaseColor.b, effectiveBase.baseColor.b) ||
      !Object.is(nextBaseColor.a, effectiveBase.baseColor.a) ||
      nextBaseColor.hex !== effectiveBase.baseColor.hex ||
      !Object.is(nextOpacity, effectiveBase.opacity) ||
      !Object.is(nextRoughness, effectiveBase.roughness) ||
      !Object.is(nextMetallic, effectiveBase.metallic) ||
      !equalValues(nextEmissive, effectiveBase.emissive) ||
      nextDecal !== effectiveBase.decal ||
      !sameTexture(nextTexture, effectiveBase.baseColorTexture ?? null);

    if (!changed) {
      if (!nextMaterialsById.has(effectiveBase.id)) {
        nextMaterialsById.set(effectiveBase.id, effectiveBase);
      }
      nextParts.push(part);
      if (grp !== undefined) {
        updatedGroupByPartId.set(
          part.id,
          sameBand(grp.band, nextBand)
            ? grp
            : { ...grp, ...(nextBand !== undefined ? { band: nextBand } : {}) },
        );
      } else if (nextBand !== undefined) {
        synthesizedGroups.push({
          partId: part.id,
          occurrence: occPathByPartId.get(part.id) ?? [model.id],
          face: null,
          material: part.material,
          band: nextBand,
        });
      }
      continue;
    }

    anyChanged = true;
    const soleOwner: boolean =
      baseMat !== undefined && materialUseCount.get(baseMat.id) === 1;
    const nextId: string =
      soleOwner && baseMat !== undefined && (!embedded || driven.has(baseMat.id))
        ? baseMat.id
        : JSON.stringify([
          materialTag ?? null,
          grp?.zoneId ?? grp?.face ?? null,
          color ?? (look.baseColor
            ? [nextBaseColor.r, nextBaseColor.g, nextBaseColor.b, nextBaseColor.a, nextBaseColor.hex]
            : nextBaseColor.hex),
          nextOpacity,
          nextRoughness,
          nextEmissive === null
            ? null
            : [
                nextEmissive.r,
                nextEmissive.g,
                nextEmissive.b,
                nextEmissive.a,
                nextEmissive.hex,
              ],
          nextDecal === true,
          nextTexture,
          ...(metallic !== undefined ? [nextMetallic] : []),
        ], (_key, value: unknown) => Object.is(value, -0) ? "-0" : value);

    if (!nextMaterialsById.has(nextId)) {
      nextMaterialsById.set(nextId, {
        ...effectiveBase,
        id: nextId,
        baseColor: nextBaseColor,
        opacity: nextOpacity,
        ...(nextOpacity < 1 && effectiveBase.alphaMode === undefined && { alphaMode: "blend" as const }),
        roughness: nextRoughness,
        metallic: nextMetallic,
        emissive: nextEmissive,
        baseColorTexture: nextTexture,
        ...(nextDecal === true ? { decal: true as const } : {}),
      });
    }
    nextParts.push(
      nextId === part.material ? part : { ...part, material: nextId },
    );
    if (grp !== undefined) {
      const nextGrp: IAutoMovieModel.IDrawingGroup = {
        partId: grp.partId,
        occurrence: grp.occurrence,
        face: grp.face,
        ...(grp.zoneId !== undefined ? { zoneId: grp.zoneId } : {}),
        material: nextId,
        ...(nextBand !== undefined ? { band: nextBand } : {}),
      };
      updatedGroupByPartId.set(part.id, nextGrp);
    } else if (nextBand !== undefined) {
      synthesizedGroups.push({
        partId: part.id,
        occurrence: occPathByPartId.get(part.id) ?? [model.id],
        face: null,
        material: nextId,
        band: nextBand,
      });
    }
  }

  const nextDrawingGroups: readonly IAutoMovieModel.IDrawingGroup[] | undefined =
    hasGroups || synthesizedGroups.length > 0
      ? [
          ...(sourceGroups ?? []).map((grp) => updatedGroupByPartId.get(grp.partId) ?? grp),
          ...synthesizedGroups,
        ]
      : undefined;

  if (!anyChanged && nextDrawingGroups === undefined) return model;
  return {
    ...model,
    ...(anyChanged
      ? {
          materials: [...nextMaterialsById.values()],
          parts: nextParts,
        }
      : {}),
    ...(nextDrawingGroups !== undefined ? { drawingGroups: nextDrawingGroups } : {}),
  };
}

function buildMetricTexture(
  image: IAutoMoviePartLayer.IImage,
): IAutoMovieTextureReference {
  const scaleU: number =
    typeof image.scaleMeters === "number" ? image.scaleMeters : image.scaleMeters[0];
  const scaleV: number =
    typeof image.scaleMeters === "number" ? image.scaleMeters : image.scaleMeters[1];
  const offU: number = image.offsetMeters?.[0] ?? 0;
  const offV: number = image.offsetMeters?.[1] ?? 0;
  return {
    asset: image.id,
    texCoord: 0,
    coordinateSource: "surface-metres",
    colorSpace: "srgb",
    transform: {
      scale: { x: 1 / scaleU, y: 1 / scaleV },
      offset: { x: -offU / scaleU, y: -offV / scaleV },
      rotationDeg: image.rotationDeg ?? 0,
    },
  };
}

function sameTexture(
  a: AutoMovieTextureBinding | null,
  b: AutoMovieTextureBinding | null,
): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  return equalValues(a, b);
}

function sameBand(
  a: readonly [number, number] | undefined,
  b: readonly [number, number] | undefined,
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  return Object.is(a[0], b[0]) && Object.is(a[1], b[1]);
}
