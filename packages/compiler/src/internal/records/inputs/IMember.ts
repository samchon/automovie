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

  /** Objects in `data` whose entire subtree is frozen plain data and needs no clone on read. */
  readonly immutable?: ReadonlySet<object>;
}
