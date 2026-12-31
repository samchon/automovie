import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { E } from "./E";
import type { IMotorcycleBuild } from "./IMotorcycleBuild";
import type { MotorcycleColored } from "./MotorcycleColored";
import type { MotorcycleDimension } from "./MotorcycleDimension";
import type { MotorcycleFeet } from "./MotorcycleFeet";

export interface ISharedInput
  extends Readonly<Partial<Record<Exclude<MotorcycleDimension, "lean">, E>>> {
  readonly feet?: MotorcycleFeet;
  readonly spokes?: number;
  readonly build?: Readonly<Partial<Pick<IMotorcycleBuild, "footrest" | "lamps">>>;
  readonly colors?: Readonly<Partial<Record<MotorcycleColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
