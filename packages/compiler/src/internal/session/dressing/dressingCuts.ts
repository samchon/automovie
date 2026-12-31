import { AutoMovieGeometryGarment, AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSection,
  IAutoMovieModelReader,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitDressingLayers } from "./admitDressingLayers";
import { dressingFinding } from "./dressingFinding";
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
  landmarks: (target: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["wearer"]> | undefined, layer: string) =>
    IAutoMovieModelProducts["wearer"]["joints"] | undefined,
  section: (
    name: string,
    target: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["wearer"]> | undefined,
    layer?: string,
  ) => IAutoMovieResult<IAutoMovieGarmentSection, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>,
): IAutoMovieResult<
  IDressingCut[],
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IDressingCut[]
> {
  const errors: ReturnType<typeof admitDressingLayers> = admitDressingLayers(
    layers,
  );
  const unfit: ReadonlySet<string | number | undefined> = new Set(
    errors.map(({ segments }) => segments[1]),
  );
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
        dressingFinding(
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
    // Both placement overrides and section requests address the expanded cut.
    if (garment.groups !== undefined) {
      const expanded = AutoMovieGeometryModel.expandGarmentGroups(garment);
      for (const warning of expanded.warnings ?? [])
        warnings.push({ ...warning, segments: [...path, ...warning.segments] });
      if (!expanded.success) for (const error of expanded.errors)
        errors.push({ ...error, segments: [...path, ...error.segments] });
      garment = expanded.value;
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
      for (
        const id of
        [...missing].sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0)
      )
        errors.push(dressingFinding(
          "human.layers", "reference", ["layers", index, "placements", id],
          "an id of a piece in this garment", "The placement names a missing piece.", id,
        ));
    }
    const required = new Set<string>();
    const names = AutoMovieGeometryGarment.sectionNames(garment.figures, required);
    const points = required.size ? landmarks(layer.cutFor, layer.id) : undefined;
    const joints = points && Object.fromEntries([...required].filter((name) => Object.hasOwn(points, name))
      .map((name) => [name, points[name]]));
    const sections: Map<string, IAutoMovieGarmentSection> = new Map();
    for (const name of names) {
      const result: ReturnType<typeof section> = section(name, layer.cutFor, layer.id);
      warnings.push(...result.warnings ?? []);
      if (result.success) sections.set(name, result.value);
      else errors.push(...result.errors);
    }
    if (sections.size !== names.size) continue;
    const fits = garment.passages?.flatMap(({ fit }) => fit ? [fit] : []);
    let wearing: Parameters<typeof cut>[3];
    if (fits?.length) {
      const requested: Set<string> = new Set();
      const inner: Set<string> = new Set();
      for (const fit of fits) {
        if (fit.section !== undefined) requested.add(fit.section);
        for (const id of fit.layers) inner.add(id);
      }
      const measured: Map<string, IAutoMovieGarmentSection> = new Map();
      for (const name of requested) {
        const same: IAutoMovieGarmentSection | undefined =
          layer.cutFor === undefined ? sections.get(name) : undefined;
        if (same) measured.set(name, same);
        else {
          const result: ReturnType<typeof section> = section(name, undefined);
          warnings.push(...result.warnings ?? []);
          if (result.success) measured.set(name, result.value);
          else errors.push(...result.errors);
        }
      }
      wearing = {
        sections: Object.fromEntries(measured),
        layers: cuts.flatMap(({ layer: earlier }) => {
          const { id, fabric, clearance } = layers[earlier]!;
          return inner.has(id) ? [{ id, thickness: fabric.thickness, clearance }] : [];
        }),
        ...(layer.fastened && { fastened: layer.fastened }),
      };
    }
    const result: ReturnType<typeof cut> = cut(
      context,
      garment,
      Object.fromEntries(sections),
      wearing,
      joints,
    );
    // The same cached cut can inherit a list in one layer and override it in another.
    function cutPath(segments: readonly (string | number)[]): (string | number)[] {
      const field = segments[0];
      return (field === "holds" || field === "passages") && layer[field] !== undefined
        ? ["layers", index, ...segments]
        : [...path, ...segments];
    }
    for (const warning of result.warnings ?? [])
      warnings.push({ ...warning, segments: cutPath(warning.segments) });
    if (!result.success) for (const error of result.errors)
      errors.push({ ...error, segments: cutPath(error.segments) });
    if (!result.value) continue;
    if (result.value.density !== layer.fabric.density)
      errors.push(dressingFinding("human.layers", "range", [...path, "density"],
        "the support fabric density", "The cut and the fabric assign different masses."));
    if (result.value.topology === null)
      errors.push(dressingFinding("human.layers", "closure", path, "a sewn topology", "A flat pattern cannot be worn."));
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
