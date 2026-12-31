import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { CoasterCarColored } from "./CoasterCarColored";
import type { CoasterCarDimension } from "./CoasterCarDimension";
import type { CoasterCarSlot } from "./CoasterCarSlot";
import type { ICoasterCarBuild } from "./ICoasterCarBuild";

export interface ICoasterCarPartInput
  extends Readonly<Partial<Record<CoasterCarDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly restraint?: boolean;
  readonly seat?: CoasterCarSlot;
  readonly wheel?: CoasterCarSlot;
  readonly restraintPart?: CoasterCarSlot;
  readonly build?: Readonly<Partial<ICoasterCarBuild>>;
  readonly colors?: Readonly<Partial<Record<CoasterCarColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
