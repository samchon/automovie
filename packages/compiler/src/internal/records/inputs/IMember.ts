import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { IField } from "./IField";

/** One declaration without its source positions. */
export interface IMember {
  readonly type: IAutoMovieDeclaration["type"];
  readonly id: string;
  readonly scope: readonly IAutoMovieCompilerOwner[];
  readonly data: Readonly<Record<string, unknown>>;
  readonly sources: readonly IAutoMovieCompilerLocation[];
  readonly fields: ReadonlyMap<string, IField>;

  /**
   * Objects whose entire subtree is frozen plain data and needs no clone on read: all those in
   * `data`, beside those of the other declarations of the same root.
   */
  readonly immutable?: ReadonlySet<object>;

  /** Lazily computed canonical SHA-256 digest over all declared fields of this member. */
  digest?: string;
}
