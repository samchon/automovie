import type { IAutoMovieHumanParts } from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../../model";

/** A builder of another region cannot take this region's landmarks. */
export function humanFeatureFactory<K extends IAutoMovieHumanParts.Feature>(
  region: K,
  name: string,
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanPartFactories.IFeatureBuilder<K> | undefined {
  if (name === "anatomical") return {
    region, revision: "1", prepare: (
      { anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<K>,
    ): IAutoMovieHumanPartFactories.IFeatureParts[K] => anatomical(),
  };
  const entries: IAutoMovieHumanPartFactories["features"] = factories?.features;
  const entry: IAutoMovieHumanPartFactories.IFeature | undefined = entries && Object.hasOwn(entries, name)
    ? entries[name]
    : undefined;
  return entry?.region === region
    ? entry as unknown as IAutoMovieHumanPartFactories.IFeatureBuilder<K>
    : undefined;
}
