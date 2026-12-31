import type { IAutoMovieTransform } from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";

export interface ILayoutAnchors {
  readonly tree: IPathTree<string, IAutoMovieTransform>;
  readonly byEntry: ReadonlyMap<string, readonly string[]>;
}
