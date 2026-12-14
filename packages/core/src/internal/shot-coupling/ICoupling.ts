import type {
  IAutoMovieAttachJob,
  IAutoMovieClip,
  IAutoMovieStagedSet,
} from "@automovie/interface";

import type { ParentPath } from "./ParentPath";

/*
 * One coupled child of the shot's coupling graph: the parents it rides, the
 * cycle walk's state and the follows baked for it.
 */
export interface ICoupling {
  node: string;
  parents: string[];

  /*
   * Where the cycle walk stands on its stack, while it is on it.
   */
  active: number | undefined;
  visited: boolean;

  /*
   * The clips baked as driving the child, once any is.
   */
  baked: IAutoMovieClip[] | undefined;

  /** Bound after the last follow has been baked, on the first rider's demand. */
  path?: ParentPath;

  /*
   * The attach jobs that couple the child, when any does.
   */
  jobs: IAutoMovieAttachJob[] | undefined;

  /*
   * The staged mount that couples the child, when it has one.
   */
  mount: IAutoMovieStagedSet.IMount | undefined;
}
