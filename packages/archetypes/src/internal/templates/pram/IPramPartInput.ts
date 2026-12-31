import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { IPramBrake } from "./IPramBrake";
import type { IPramBuild } from "./IPramBuild";
import type { IPramHood } from "./IPramHood";
import type { PramColored } from "./PramColored";
import type { PramDimension } from "./PramDimension";

export interface IPramPartInput
  extends Readonly<Partial<Record<PramDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly size?: "published" | "specimen";
  readonly spokes?: number;
  readonly frontWheels?: "swivel" | "fixed";
  readonly hood?: Readonly<IPramHood>;
  readonly brake?: Readonly<IPramBrake>;
  readonly build?: Readonly<Partial<IPramBuild>>;
  readonly colors?: Readonly<Partial<Record<PramColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
