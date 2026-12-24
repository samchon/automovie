import type { IAutoMovieShotPath } from "./IAutoMovieShotPath";

/** Follow a point moving along a path on the shot clock. */
export interface IAutoMovieShotTargetPath extends Pick<
  IAutoMovieShotPath,
  "type" | "location" | "path" | "keys"
> {}
