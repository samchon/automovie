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
  /** Why the reader could not supply the recorded bytes. */
  refusal?: string;
  records: ReadonlyMap<string, IAutoMovieAssetProvenance>;
}
