import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { BicycleColored } from "./BicycleColored";
import type { BicycleDimension } from "./BicycleDimension";
import type { IBicycleBuild } from "./IBicycleBuild";
import type { IBicycleGear } from "./IBicycleGear";

export interface IBicyclePartInput
  extends Readonly<Partial<Record<BicycleDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly gears?: readonly IBicycleGear[];
  readonly spokes?: number;
  readonly build?: Readonly<Partial<IBicycleBuild>>;
  readonly colors?: Readonly<Partial<Record<BicycleColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
