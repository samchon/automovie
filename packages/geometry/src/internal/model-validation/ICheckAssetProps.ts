import {
  IAutoMovieAssetProvenance,
  type AutoMovieTextureMediaType,
  type IAutoMovieTextureClosureInput,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import type { IAssetConsumer } from "./IAssetConsumer";

export interface ICheckAssetProps {
  asset: string;
  path: string;
  consumer: IAssetConsumer;
  media: ReadonlySet<AutoMovieTextureMediaType>;
  out: IAutoMovieViolationCollector;
  input: IAutoMovieTextureClosureInput;
  records: ReadonlyMap<string, IAutoMovieAssetProvenance>;
}
