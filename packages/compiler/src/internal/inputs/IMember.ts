import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { IField } from "./IField";

export interface IMember {
  readonly type: IAutoMovieDeclaration["type"];
  readonly id: string;
  readonly scope: readonly IAutoMovieCompilerOwner[];
  readonly data: Readonly<Record<string, unknown>>;
  readonly sources: readonly IAutoMovieCompilerLocation[];
  readonly fields: ReadonlyMap<string, IField>;
  readonly created: number;
  readonly revised: number;
}
