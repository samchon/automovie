import type { IAutoMovieNodeChannel } from "@automovie/interface";

/** An animated transform or morph array in the common hierarchy. */
export interface IGltfNodeTarget {
  /** Index into the node table. */
  readonly node: number;
  /** Target glTF animation path. */
  readonly path: IAutoMovieNodeChannel["path"];
}
