import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieDrawingFeature,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

export function drawingPartDemand(
  environment: IAutoMovieBuiltEnvironment,
  wholeElements: readonly string[],
  features: readonly IAutoMovieDrawingFeature[],
): (model: IAutoMovieModel, part: IAutoMovieModelPart) => boolean {
  const modelsByElement: Map<string, string | null> = new Map();
  for (const element of environment.elements)
    if (!modelsByElement.has(element.id))
      modelsByElement.set(element.id, element.model);
  const whole: Set<string | null | undefined> = new Set(
    wholeElements.map((id: string): string | null | undefined =>
      modelsByElement.get(id),
    ),
  );
  const parts: Map<string, Set<string>> = new Map();
  for (const feature of features) {
    if (feature.kind === "axis") continue;
    const model: string | null | undefined = modelsByElement.get(
      feature.element,
    );
    if (model === null || model === undefined) continue;
    if (feature.part === null) whole.add(model);
    else {
      const own: Set<string> | undefined = parts.get(model);
      if (own === undefined) parts.set(model, new Set([feature.part]));
      else own.add(feature.part);
    }
  }
  return (model: IAutoMovieModel, part: IAutoMovieModelPart): boolean => whole.has(model.id) ||
    parts.get(model.id)?.has(part.id) === true;
}
