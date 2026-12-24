import type { IAutoMovieTransform } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../model/IAutoMovieGltfInspection";

/** The joints of one glTF skin as the file states them, for any body. */
export interface IAutoMovieDocumentSkeleton {
  /** Place of the skin in the file. */
  index: number;

  /** Declared name, or `null`. */
  name: string | null;

  /** Every joint in the skin's order. */
  joints: IAutoMovieDocumentSkeleton.IJoint[];

  /** What breaks the format and how it was read. Absent if nothing does. */
  findings?: IAutoMovieGltfInspection.IFinding[];
}

/** Parts of a document skeleton. */
export namespace IAutoMovieDocumentSkeleton {
  /** One joint with its rest and its bind. */
  export interface IJoint {
    /** Node index, the number in the id `node_{index}` of an ingested node. */
    node: number;

    /** Node name, or `null`. Names may repeat. */
    name: string | null;

    /** Place in `joints` of the nearest joint above, or `null` without one. */
    parent: number | null;

    /**
     * Rest relative to that joint, or to the scene without one. Nodes in between
     * are composed into it. The bind pose may differ from the rest.
     */
    rest: IAutoMovieTransform;

    /**
     * The column-major rest matrix if `rest` cannot give it back, as with a shear.
     * Otherwise `null`.
     */
    matrix: number[] | null;

    /** Column-major inverse bind matrix, identity if the skin has none. */
    inverseBind: number[];
  }
}
