import { IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";
import { address } from "./address";

export function createPartIndex(
  models: ReadonlyMap<string, IAutoMovieModel>,
): (modelId: string, partAddress: string) => IAutoMovieModelPart | undefined {
  const indexes: Map<string, Map<string, IAutoMovieModelPart>> = new Map();
  return (
    modelId: string,
    partAddress: string,
  ): IAutoMovieModelPart | undefined => {
    let parts: Map<string, IAutoMovieModelPart> | undefined =
      indexes.get(modelId);
    if (parts === undefined) {
      const model: IAutoMovieModel | undefined = models.get(modelId);
      if (model === undefined) return undefined;
      parts = new Map();
      for (const part of model.parts) {
        const key: string = address(
          "prototype-part",
          model.id,
          part.id,
        );
        if (!parts.has(key)) parts.set(key, part);
      }
      indexes.set(modelId, parts);
    }
    return parts.get(partAddress);
  };
}
