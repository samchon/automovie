import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { StorageMaterial } from "./StorageMaterial";
import type { StorageMeasure } from "./StorageMeasure";

export interface IStorageDoorInput {
  readonly memberName: string;
  readonly sign: 1 | -1;
  readonly edge: StorageMeasure;
  readonly width: StorageMeasure;
  readonly low: StorageMeasure;
  readonly high: StorageMeasure;
  readonly face: StorageMeasure;
  readonly leaf: StorageMeasure;
  readonly material: StorageMaterial;
  readonly swing: StorageMeasure;
  readonly pull: Readonly<{
    readonly name: string;
    readonly height: StorageMeasure;
    readonly inset: StorageMeasure;
    readonly length: StorageMeasure;
    readonly diameter: StorageMeasure;
    readonly clearance: StorageMeasure;
  }>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
