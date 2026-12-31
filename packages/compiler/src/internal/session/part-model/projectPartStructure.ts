import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLayer,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
  IAutoMoviePartWeb,
} from "@automovie/interface";

import { setOwnProperty } from "../../records/setOwnProperty";
import { canProjectLook } from "./canProjectLook";
import type { createPartGroupReader } from "./createPartGroupReader";

type Expand = ReturnType<typeof createPartGroupReader>;

/** Canonical neutral swatch sentinel keeping stated-vs-unstated warnings and face splits invariant on recolour. */
const STRUCTURAL_COLOR_SENTINEL = "#808080" as const;
const STRUCTURAL_ROUGHNESS_SENTINEL = 0.5 as const;

/**
 * Project a bound `IAutoMoviePartUse` into its structural-only form (#8822).
 *
 * Preserves shape geometry, extrusion `paintZones` segment keys (with neutral swatch
 * sentinel so Geometry splits face-group chunks once), substance (`material`), physical
 * `"cover"` layers (`order`, `faces`, `when`, `thickness`, `substance`), structural
 * `"coat"` layer targets (`order`, `faces`, `when` with neutral sentinel so Geometry
 * validates faces/orders and emits disjoint `drawingGroups` with raw surface-metre UVs
 * once), `weight`, `hollow`, `ports`, `sites`, `boundaries`, `yields`, `form`, `flight`,
 * `joins`, `controls`, `outputs`, `rig`, `totalKg`, `balance`, `share`, `copies`,
 * `course`, `mirror`, `slot`, and `detail`.
 *
 * Normalizes valid leaf/web/cover/zone/coat swatches, metallic, roughness, opacity, emissive,
 * decal, and image bindings so editing appearance alone leaves the structural projection
 * deep-equal and stops `partModel.compile` invalidation.
 */
export function projectPartStructure(
  use: IAutoMoviePartUse,
  expand?: Expand,
): IAutoMoviePartUse {
  // A raw referenced assembly can still contain an unselected or missing
  // source. Binding owns that decision and its authored finding path.
  if (use.part === undefined || use.part === null) return use;
  const projectedPart =
    use.part.type === "reference"
      ? use.part
      : projectPartValue(use.part, expand);
  if (projectedPart === use.part && use.coats === undefined) return use;
  const { coats: _coats, ...structural } = use;
  return { ...structural, part: projectedPart };
}

function projectPartValue(part: IAutoMoviePart, expand?: Expand): IAutoMoviePart {
  if (part.type === "leaf") return projectLeafStructure(part);
  if (part.type === "assembly") return projectAssemblyStructure(expand ? expand(part) : part, expand);
  return part;
}

function projectLeafStructure(leaf: IAutoMoviePartLeaf): IAutoMoviePartLeaf {
  const el = leaf.element;
  if (!canProjectLook(el, leaf.layers)) return leaf;
  let shape = el.shape;
  if (
    shape.type === "extrusion" &&
    "paintZones" in shape &&
    Array.isArray(shape.paintZones) &&
    shape.paintZones.length > 0
  ) {
    let zonesChanged: boolean = false;
    const normalizedZones = shape.paintZones.map((zone) => {
      if (
        zone.color === STRUCTURAL_COLOR_SENTINEL &&
        zone.material === undefined
      ) {
        return zone;
      }
      zonesChanged = true;
      return {
        id: zone.id,
        segment: zone.segment,
        color: STRUCTURAL_COLOR_SENTINEL,
      };
    });
    if (zonesChanged) {
      shape = { ...shape, paintZones: normalizedZones } as typeof shape;
    }
  }

  const nextColor =
    el.color !== undefined || el.baseColor !== undefined ? STRUCTURAL_COLOR_SENTINEL : undefined;
  const nextRoughness =
    el.roughness !== undefined ? STRUCTURAL_ROUGHNESS_SENTINEL : undefined;
  const nextMetallic = el.metallic !== undefined ? 0 : undefined;
  // When only opacity/emissive/decal is authored without material/color/roughness,
  // retain a neutral opacity sentinel so `partLook` still emits a material slot.
  const needsOpacitySentinel: boolean =
    el.material === undefined &&
    el.substance === undefined &&
    el.metallic === undefined &&
    nextColor === undefined &&
    el.roughness === undefined &&
    (el.opacity !== undefined || el.emissive !== undefined || el.decal === true);
  const nextOpacity = needsOpacitySentinel ? 1 : undefined;

  const elementChanged: boolean =
    shape !== el.shape ||
    el.baseColor !== undefined ||
    el.color !== nextColor ||
    el.roughness !== nextRoughness ||
    el.metallic !== nextMetallic ||
    el.opacity !== nextOpacity ||
    el.emissive !== undefined ||
    el.decal !== undefined;

  let nextLayers: IAutoMoviePartLeaf["layers"] = leaf.layers;
  if (leaf.layers !== undefined && leaf.layers.length > 0) {
    let layersChanged: boolean = false;
    const structuralLayers: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLayer, string>[] = [];
    for (const layer of leaf.layers) {
      // A face override needs a group. On the whole leaf, keep whether
      // colour and roughness were stated so missing-look findings survive.
      const face = (layer.faces?.length ?? 0) > 0;
      const swatch = face || layer.color !== undefined ? STRUCTURAL_COLOR_SENTINEL : undefined;
      const roughness = layer.roughness !== undefined ? STRUCTURAL_ROUGHNESS_SENTINEL : undefined;
      const finish = {
        ...(swatch !== undefined && { color: swatch }),
        ...(roughness !== undefined && { roughness }),
        ...(layer.opacity !== undefined && { opacity: 1 }),
      };
      if (layer.type === "cover") {
        const normalizedCover: IAutoMovieModelDeclaration.IBind<
          IAutoMoviePartLayer.ICover,
          string
        > = {
          type: "cover",
          order: layer.order,
          thickness: layer.thickness,
          substance: layer.substance,
          ...(layer.faces !== undefined ? { faces: layer.faces } : {}),
          ...(layer.when !== undefined ? { when: layer.when } : {}),
          ...finish,
        };
        if (
          layer.color !== swatch ||
          layer.roughness !== undefined ||
          layer.opacity !== undefined ||
          layer.emissive !== undefined ||
          layer.image !== undefined
        ) {
          layersChanged = true;
        }
        structuralLayers.push(normalizedCover);
      } else {
        const normalizedCoat: IAutoMovieModelDeclaration.IBind<
          IAutoMoviePartLayer.ICoat,
          string
        > = {
          type: "coat",
          order: layer.order,
          ...(layer.faces !== undefined ? { faces: layer.faces } : {}),
          ...(layer.when !== undefined ? { when: layer.when } : {}),
          ...finish,
        };
        if (
          layer.color !== swatch ||
          layer.material !== undefined ||
          layer.roughness !== undefined ||
          layer.opacity !== undefined ||
          layer.emissive !== undefined ||
          layer.decal !== undefined ||
          layer.image !== undefined
        ) {
          layersChanged = true;
        }
        structuralLayers.push(normalizedCoat);
      }
    }
    if (layersChanged) nextLayers = structuralLayers;
  }

  if (!elementChanged && nextLayers === leaf.layers) return leaf;

  const {
    color: _c,
    baseColor: _baseColor,
    opacity: _o,
    roughness: _r,
    metallic: _m,
    emissive: _e,
    decal: _d,
    ...structuralElement
  } = el;
  const nextElement: IAutoMoviePartLeaf["element"] = {
    ...structuralElement,
    shape,
    ...(nextColor !== undefined ? { color: nextColor } : {}),
    ...(nextRoughness !== undefined ? { roughness: nextRoughness } : {}),
    ...(nextMetallic !== undefined ? { metallic: nextMetallic } : {}),
    ...(nextOpacity !== undefined ? { opacity: nextOpacity } : {}),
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
  expand?: Expand,
): IAutoMoviePartAssembly {
  let usesChanged: boolean = false;
  const nextUses: Record<string, IAutoMoviePartUse> = {};
  for (const [key, childUse] of Object.entries(assembly.uses)) {
    const projected = projectPartStructure(childUse, expand);
    if (projected !== childUse) usesChanged = true;
    setOwnProperty(nextUses, key, projected);
  }

  const webs = assembly.webs && projectWebs(assembly.webs);
  const covers = assembly.covers && projectWebs(assembly.covers);
  if (!usesChanged && webs === assembly.webs && covers === assembly.covers) return assembly;
  return {
    ...assembly,
    uses: usesChanged ? nextUses : assembly.uses,
    ...(webs && { webs }),
    ...(covers && { covers }),
  };
}

/** Sector covers and explicitly anchored webs share the same finish fields. */
function projectWebs<
  T extends IAutoMovieModelDeclaration.IBind<IAutoMoviePartWeb | IAutoMoviePartWeb.ICover, string>,
>(rows: Readonly<Record<string, T>>): Readonly<Record<string, T>> {
  let changed: Record<string, T> | undefined;
  for (const [key, web] of Object.entries(rows)) {
    if (!canProjectLook(web)) continue;
    const color = web.color !== undefined ? STRUCTURAL_COLOR_SENTINEL : undefined;
    const roughness = web.roughness !== undefined ? STRUCTURAL_ROUGHNESS_SENTINEL : undefined;
    if (web.color === color && web.roughness === roughness && web.opacity === undefined) continue;
    changed ??= { ...rows };
    const { color: _c, opacity: _o, roughness: _r, ...rest } = web;
    setOwnProperty(changed, key, {
      ...rest,
      ...(color !== undefined && { color }),
      ...(roughness !== undefined && { roughness }),
    });
  }
  return changed ?? rows;
}
