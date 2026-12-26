import type { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSection,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitDressingLayers } from "./admitDressingLayers";
import { humanFinding } from "./humanFinding";
import { readLayerGarment } from "./readLayerGarment";

/**
 * Cut only the sections read by each garment. Retain errors in dressing order.
 *
 * A layer that has no sewn cut, or whose support or cloth nothing can hang on, is left out
 * by itself and all others are worn.
 *
 * @returns The cut of each layer that is worn, with the layer's place in the dressing.
 */
export function dressingCuts(
  context: IAutoMovieCompilerQueryContext,
  owners: readonly IAutoMovieCompilerOwner[],
  layers: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>,
  cut: ReturnType<typeof AutoMovieGeometryGarment.install>,
  section: (
    name: string,
    target: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["wearer"]> | undefined,
  ) => IAutoMovieResult<IAutoMovieGarmentSection, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>,
): IAutoMovieResult<
  IDressingCut[],
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IDressingCut[]
> {
  const errors: ReturnType<typeof admitDressingLayers> = admitDressingLayers(
    layers,
  );
  const unfit: ReadonlySet<string | number | undefined> = new Set(errors.map(({ segments }) => segments[1]));
  const warnings: typeof errors = [];
  const cuts: IDressingCut[] = [];
  for (const [index, layer] of layers.entries()) {
    let garment: ReturnType<typeof readLayerGarment> = readLayerGarment(
      context,
      layer,
      owners,
    );
    const path: (string | number)[] = ["layers", index, "garment"];
    if (!garment) {
      errors.push(
        humanFinding(
          "human.layers",
          "reference",
          path,
          "a declared cut",
          "Missing garment.",
          layer.garment.id,
        ),
      );
      continue;
    }
    const { placements } = layer;
    if (placements) {
      const missing: Set<string> = new Set(Object.keys(placements));
      garment = {
        ...garment,
        pieces: garment.pieces.map((piece) => {
          if (!missing.delete(piece.id)) return piece;
          return { ...piece, placement: placements[piece.id]! };
        }),
      };
      for (const id of [...missing].sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0))
        errors.push(humanFinding(
          "human.layers", "reference", ["layers", index, "placements", id],
          "an id of a piece in this garment", "The placement names a missing piece.", id,
        ));
    }
    const names: Set<string> = new Set();
    function collect(value: IAutoMovieGarmentDeclaration.Formula): void {
      if (typeof value !== "object") return;
      switch (value.type) {
        case "section":
        case "section-height":
          names.add(value.section);
          break;
        case "tan":
          collect(value.degrees);
          break;
        case "leastBy":
          for (const choice of value.values) {
            collect(choice.by);
            collect(choice.value);
          }
          break;
        case "least":
        case "most":
        case "product":
        case "sum":
          for (const component of value.values) collect(component);
      }
    }
    for (const figure of garment.figures ?? []) collect(figure.value);
    const sections: Map<string, IAutoMovieGarmentSection> = new Map();
    for (const name of names) {
      const result: ReturnType<typeof section> = section(name, layer.cutFor);
      if (result.success) sections.set(name, result.value);
      else errors.push(...result.errors);
    }
    if (sections.size !== names.size) continue;
    const result: ReturnType<typeof cut> = cut(
      context,
      garment,
      Object.fromEntries(sections),
    );
    for (const warning of result.warnings ?? [])
      warnings.push({ ...warning, segments: [...path, ...warning.segments] });
    if (!result.success) for (const error of result.errors)
      errors.push({ ...error, segments: [...path, ...error.segments] });
    if (!result.value) continue;
    if (result.value.density !== layer.fabric.density)
      errors.push(humanFinding("human.layers", "range", [...path, "density"],
        "the support fabric density", "The cut and the fabric assign different masses."));
    if (result.value.topology === null)
      errors.push(humanFinding("human.layers", "closure", path, "a sewn topology", "A flat pattern cannot be worn."));
    else if (!unfit.has(index)) cuts.push({ layer: index, cut: result.value });
  }
  const told = warnings.length ? { warnings } : {};
  return errors.length
    ? { success: false, value: cuts, errors, ...told }
    : { success: true, value: cuts, ...told };
}

/** A layer that can be worn. */
interface IDressingCut {
  /** The layer's place in the dressing. */
  readonly layer: number;
  readonly cut: IAutoMovieGarmentCut;
}
