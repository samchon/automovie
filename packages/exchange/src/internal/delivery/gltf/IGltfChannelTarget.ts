import type { IAutoMovieExportSource } from "@automovie/interface";

/** A node in the common hierarchy and an animatable property. */
export interface IGltfChannelTarget {
  /** Index into the node table. */
  readonly node: number;
  /** Target glTF animation path. */
  readonly path: IAutoMovieExportSource.IChannel["path"];
}
