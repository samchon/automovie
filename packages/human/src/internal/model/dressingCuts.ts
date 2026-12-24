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
 * @returns The cuts of the layers up to the first that has none, or null where a layer
 *   states a support or a cloth that nothing can hang on.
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
  IAutoMovieGarmentCut[],
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieGarmentCut[] | null
> {
  const errors: ReturnType<typeof admitDressingLayers> = admitDressingLayers(
    layers,
  );
  const admitted: boolean = errors.length === 0;
  const warnings: typeof errors = [];
  const cuts: IAutoMovieGarmentCut[] = [];
  for (const [index, layer] of layers.entries()) {
    const garment: ReturnType<typeof readLayerGarment> = readLayerGarment(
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
    if (cuts.length === index) cuts.push(result.value);
  }
  const told = warnings.length ? { warnings } : {};
  return errors.length
    ? { success: false, value: admitted ? cuts : null, errors, ...told }
    : { success: true, value: cuts, ...told };
}
