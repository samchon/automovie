import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLayer,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
  IAutoMoviePartWeb,
} from "@automovie/interface";

/** Canonical neutral swatch sentinel keeping stated-vs-unstated warnings invariant on recolour. */
const STRUCTURAL_COLOR_SENTINEL = "#808080" as const;
const STRUCTURAL_ROUGHNESS_SENTINEL = 0.5 as const;

/**
 * Pure per-leaf visual look fields extracted before structural assembly (#8822).
 *
 * Kept strictly separate from structural geometry, substance, cover thickness and mass
 * inputs so editing a swatch, roughness, opacity, emissive, `paintZones`, or `"coat"`
 * layer backdates `partModel.structure` and skips `assemblePartModel` / `buildForms`.
 */
export interface IPartLookEntry {
  readonly material?: string;
  readonly color?: string;
  readonly opacity?: number;
  readonly roughness?: number;
  readonly emissive?: IAutoMovieColor;
  readonly decal?: true;
  readonly paintZones?: readonly {
    readonly id: string;
    readonly segment: string;
    readonly material?: string;
    readonly color?: string;
  }[];
  readonly layers?: readonly IAutoMoviePartLayer[];
}

/**
 * Project a bound `IAutoMoviePartUse` into its structural-only form (#8822).
 *
 * Preserves shape geometry (without `paintZones`), substance (`material`), physical
 * `"cover"` layers (`order`, `faces`, `when`, `thickness`, `substance`), `weight`,
 * `hollow`, `ports`, `sites`, `boundaries`, `yields`, `form`, `flight`, `joins`,
 * `controls`, `outputs` target identities, `rig`, `totalKg`, `balance`, `share`,
 * `copies`, `course`, `mirror`, `slot`, and `detail`.
 *
 * Normalizes visual-only leaf/web swatches, roughness, opacity, emissive, decal,
 * extrusion `paintZones`, and `"coat"` layers so changing visual appearance alone
 * leaves the structural projection deep-equal and stops `partModel.compile` invalidation.
 */
export function projectPartUseStructure(
  use: IAutoMoviePartUse,
): IAutoMoviePartUse {
  const projectedPart =
    use.part.type === "reference"
      ? use.part
      : projectPartStructure(use.part);
  if (projectedPart === use.part) return use;
  return { ...use, part: projectedPart };
}

function projectPartStructure(part: IAutoMoviePart): IAutoMoviePart {
  if (part.type === "leaf") return projectLeafStructure(part);
  if (part.type === "assembly") return projectAssemblyStructure(part);
  return part;
}

function projectLeafStructure(leaf: IAutoMoviePartLeaf): IAutoMoviePartLeaf {
  const el = leaf.element;
  let shape = el.shape;
  if (
    shape.type === "extrusion" &&
    "paintZones" in shape &&
    shape.paintZones !== undefined
  ) {
    const { paintZones: _ignored, ...restShape } = shape;
    shape = restShape as typeof shape;
  }

  const nextColor =
    el.color !== undefined ? STRUCTURAL_COLOR_SENTINEL : undefined;
  const nextRoughness =
    el.roughness !== undefined ? STRUCTURAL_ROUGHNESS_SENTINEL : undefined;
  const elementChanged: boolean =
    shape !== el.shape ||
    el.color !== nextColor ||
    el.roughness !== nextRoughness ||
    el.opacity !== undefined ||
    el.emissive !== undefined ||
    el.decal !== undefined;

  let nextLayers: IAutoMoviePartLeaf["layers"] = leaf.layers;
  if (leaf.layers !== undefined) {
    const structuralCovers: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLayer, string>[] = [];
    for (const layer of leaf.layers) {
      if (layer.type !== "cover") continue;
      // Keep physical thickness, substance, faces, when, and order among covers; strip visual overrides.
      structuralCovers.push({
        type: "cover",
        order: layer.order,
        thickness: layer.thickness,
        substance: layer.substance,
        ...(layer.faces !== undefined ? { faces: layer.faces } : {}),
        ...(layer.when !== undefined ? { when: layer.when } : {}),
      });
    }
    nextLayers = structuralCovers.length > 0 ? structuralCovers : undefined;
  }

  if (!elementChanged && nextLayers === leaf.layers) return leaf;

  const {
    color: _c,
    opacity: _o,
    roughness: _r,
    emissive: _e,
    decal: _d,
    ...structuralElement
  } = el;
  const nextElement: IAutoMoviePartLeaf["element"] = {
    ...structuralElement,
    shape,
    ...(nextColor !== undefined ? { color: nextColor } : {}),
    ...(nextRoughness !== undefined ? { roughness: nextRoughness } : {}),
  };
  const { layers: _oldLayers, ...restLeaf } = leaf;
  return {
    ...restLeaf,
    element: nextElement,
    ...(nextLayers !== undefined ? { layers: nextLayers } : {}),
  };
}

function projectAssemblyStructure(
  assembly: IAutoMoviePartAssembly,
): IAutoMoviePartAssembly {
  let usesChanged: boolean = false;
  const nextUses: Record<string, IAutoMoviePartUse> = {};
  for (const [key, childUse] of Object.entries(assembly.uses)) {
    const projected = projectPartUseStructure(childUse);
    if (projected !== childUse) usesChanged = true;
    nextUses[key] = projected;
  }

  let websChanged: boolean = false;
  let nextWebs: IAutoMoviePartAssembly["webs"] = assembly.webs;
  if (assembly.webs !== undefined) {
    const strippedWebs: Record<
      string,
      IAutoMovieModelDeclaration.IBind<IAutoMoviePartWeb, string>
    > = {};
    for (const [key, web] of Object.entries(assembly.webs)) {
      const nextColor =
        web.color !== undefined ? STRUCTURAL_COLOR_SENTINEL : undefined;
      const nextRoughness =
        web.roughness !== undefined ? STRUCTURAL_ROUGHNESS_SENTINEL : undefined;
      if (
        web.color !== nextColor ||
        web.roughness !== nextRoughness ||
        web.opacity !== undefined
      ) {
        websChanged = true;
        const { color: _c, opacity: _o, roughness: _r, ...restWeb } = web;
        strippedWebs[key] = {
          ...restWeb,
          ...(nextColor !== undefined ? { color: nextColor } : {}),
          ...(nextRoughness !== undefined ? { roughness: nextRoughness } : {}),
        };
      } else {
        strippedWebs[key] = web;
      }
    }
    if (websChanged) nextWebs = strippedWebs;
  }

  if (!usesChanged && !websChanged) return assembly;
  return {
    ...assembly,
    uses: usesChanged ? nextUses : assembly.uses,
    ...(websChanged ? { webs: nextWebs } : {}),
  };
}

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
