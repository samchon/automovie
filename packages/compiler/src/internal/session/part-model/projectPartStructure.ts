import type {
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
export function projectPartStructure(
  use: IAutoMoviePartUse,
): IAutoMoviePartUse {
  const projectedPart =
    use.part.type === "reference"
      ? use.part
      : projectPartValue(use.part);
  if (projectedPart === use.part) return use;
  return { ...use, part: projectedPart };
}

function projectPartValue(part: IAutoMoviePart): IAutoMoviePart {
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
    const projected = projectPartStructure(childUse);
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
