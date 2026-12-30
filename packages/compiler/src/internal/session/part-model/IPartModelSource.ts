import type { IAutoMoviePartUse } from "@automovie/interface";

import type { IDroppedExports } from "./IDroppedExports";
import type { IPartGiven } from "./IPartGiven";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartOutline } from "./IPartOutline";

type Scope = IPartModelKey["scope"];

/** The registered part models that a tree refers to. */
export interface IPartModelSource {
  /** Select an exact declaration, tracking each nearer miss for an unqualified reference. */
  readonly select?: (id: string, scope?: Scope) => IPartModelKey;

  /** The declared root of a model, or null where none has this id. */
  readonly resolve: (id: string, scope?: Scope) => IAutoMoviePartUse | null;

  /** What is known of a declared model before it is compiled. */
  readonly outline: (id: string, scope?: Scope) => IPartOutline;

  /** Cached choice-omitted public exports for a registered model under the given inputs. */
  readonly dropped?: (id: string, given?: IPartGiven, scope?: Scope) => IDroppedExports | undefined;
}
