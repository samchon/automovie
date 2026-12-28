import type { IAutoMovieShapeWeight } from "@automovie/interface";

import type { IFaceColumn } from "./IFaceColumn";

/** A shape into which a mark of the face changes. */
export interface IFaceKey {
  /** Name of its morph target, unique within the mark. */
  readonly name: string;

  /** The whole mark at full weight, with as many columns as at rest. */
  readonly columns: readonly IFaceColumn[];

  /** How far the mark is carried ahead at full weight, metres. Absent, not at all. */
  readonly ahead?: number;

  /** The values of the rig that it follows. */
  readonly factors: IAutoMovieShapeWeight["factors"];
}
