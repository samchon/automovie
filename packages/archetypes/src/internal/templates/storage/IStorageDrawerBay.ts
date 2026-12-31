import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { StorageMaterial } from "./StorageMaterial";
import type { StorageMeasure } from "./StorageMeasure";

export interface IStorageDrawerBay {
  readonly key: string;
  readonly material: StorageMaterial;
  readonly middle: StorageMeasure;
  readonly pitch: StorageMeasure;
  readonly inner: StorageMeasure;
  readonly back: StorageMeasure;
  readonly mouth: StorageMeasure;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
