import type { IAutoMovieCompilerModelProvider, IAutoMoviePartMount, IAutoMoviePartUse } from "@automovie/interface";

import type { IBoundPartTree } from "./IBoundPartTree";
import type { IDroppedExports } from "./IDroppedExports";
import type { IPartGiven } from "./IPartGiven";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartOutline } from "./IPartOutline";
import type { resolvePartDraw } from "./resolvePartDraw";

type Scope = IPartModelKey["scope"];

/** The registered part models that a tree refers to. */
export interface IPartModelSource {
  /** Charge visited group indices before generating their declarations. */
  readonly visitGroup?: (count: number) => void;

  /** One session answer for equal draws, independent of their occurrence paths. */
  readonly draw?: typeof resolvePartDraw;
  readonly measure?: (
    mount: IAutoMoviePartMount,
    source: readonly (string | number)[],
    names: readonly string[],
  ) => IAutoMovieCompilerModelProvider.ICarrier["measured"] | undefined;

  /** Select an exact declaration, tracking each nearer miss for an unqualified reference. */
  readonly select?: (id: string, scope?: Scope) => IPartModelKey;

  /** The declared root of a model, or null where none has this id. */
  readonly resolve: (id: string, scope?: Scope) => IAutoMoviePartUse | null;

  /** What is known of a declared model before it is compiled. */
  readonly outline: (id: string, scope?: Scope) => IPartOutline;

  /** Root quantities from the same bound occurrence used for assembly. */
  readonly drawn?: (id: string, given?: IPartGiven, scope?: Scope) => IBoundPartTree["drawn"] | undefined;

  /** Cached choice-omitted public exports for a registered model under the given inputs. */
  readonly dropped?: (id: string, given?: IPartGiven, scope?: Scope) => IDroppedExports | undefined;
}
