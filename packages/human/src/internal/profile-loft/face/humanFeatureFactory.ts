import type { IAutoMovieHumanParts } from "@automovie/interface";

import type { IAutoMovieHumanPartFactories as Factories } from "../../../model";

/** A builder of another region cannot take this region's landmarks. */
export function humanFeatureFactory<K extends IAutoMovieHumanParts.Feature>(
  region: K,
  name: string,
  factories?: Factories,
): Factories.IFeatureBuilder<K> | undefined {
  if (name === "anatomical") return {
    region, revision: "1", prepare: (
      { anatomical }: Factories.IFeatureInput<K>,
    ): Factories.IFeatureParts[K] => anatomical(),
  };
  const entries: Factories["features"] = factories?.features;
  const entry: Factories.IFeature | undefined = entries && Object.hasOwn(entries, name)
    ? entries[name]
    : undefined;
  return entry?.region === region
    ? entry as unknown as Factories.IFeatureBuilder<K>
    : undefined;
}
