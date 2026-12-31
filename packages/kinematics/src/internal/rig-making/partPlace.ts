import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelSource } from "./IModelSource";

/** Where a part lies at rest in the model: at its centre of mass, else at its own origin, or `null` without either. */
export function partPlace(
  { features, moments }: Pick<IModelSource, "features" | "moments">,
  part: string,
): IAutoMovieVector3 | null {
  return Object.hasOwn(moments, part)
    ? moments[part]!.centerOfMass
    : (features.find(({ partId }) => partId === part)?.frame.translation ?? null);
}

export namespace partPlace {
  /** Share the first feature of each part while gathering the loads of one model. */
  export function reader(
    source: Pick<IModelSource, "features" | "moments">,
  ): (part: string) => IAutoMovieVector3 | null {
    let origins: Map<string, IModelSource["features"][number]> | undefined;
    let next = 0;
    return (part) => {
      if (Object.hasOwn(source.moments, part)) return source.moments[part]!.centerOfMass;
      const known = origins?.get(part);
      if (known) return known.frame.translation;
      const features = source.features;
      while (next < features.length) {
        const feature = features[next++]!;
        const { partId } = feature;
        origins ??= new Map();
        if (!origins.has(partId)) origins.set(partId, feature);
        if (partId === part) return feature.frame.translation;
      }
      return null;
    };
  }
}
