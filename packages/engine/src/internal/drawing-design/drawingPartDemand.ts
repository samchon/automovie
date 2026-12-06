import type { IAutoMovieBuiltEnvironment, IAutoMovieDrawingFeature, IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";

export function drawingPartDemand(
  environment: IAutoMovieBuiltEnvironment,
  wholeElements: readonly string[],
  features: readonly IAutoMovieDrawingFeature[],
): (model: IAutoMovieModel, part: IAutoMovieModelPart) => boolean {
  const modelsByElement = new Map<string, string | null>();
  for (const element of environment.elements)
    if (!modelsByElement.has(element.id)) modelsByElement.set(element.id, element.model);
  const whole = new Set(wholeElements.map((id) => modelsByElement.get(id)));
  const parts = new Map<string, Set<string>>();
  for (const feature of features) {
    if (feature.kind === "axis") continue;
    const model = modelsByElement.get(feature.element);
    if (model === null || model === undefined) continue;
    if (feature.part === null) whole.add(model);
    else {
      const own = parts.get(model);
      if (own === undefined) parts.set(model, new Set([feature.part]));
      else own.add(feature.part);
    }
  }
  return (model, part): boolean => whole.has(model.id) || parts.get(model.id)?.has(part.id) === true;
}
