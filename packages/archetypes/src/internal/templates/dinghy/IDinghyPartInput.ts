import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { DinghyColored } from "./DinghyColored";
import type { DinghyDimension } from "./DinghyDimension";
import type { E } from "./E";
import type { IDinghyBuild } from "./IDinghyBuild";

export interface IDinghyPartInput
  extends Readonly<Partial<Record<Exclude<DinghyDimension, "luff">, E>>> {
  readonly jib?: "fitted" | "none";
  readonly build?: Readonly<Partial<IDinghyBuild>>;
  readonly colors?: Readonly<Partial<Record<DinghyColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
