import type { IAutoMoviePartUse } from "@automovie/interface";

import type { IPartOutline } from "./IPartOutline";

/** The registered part models that a tree refers to. */
export interface IPartModelSource {
  /** The declared root of a model, or null where none has this id. */
  readonly resolve: (id: string) => IAutoMoviePartUse | null;

  /** What is known of a declared model before it is compiled. */
  readonly outline: (id: string) => IPartOutline;
}
