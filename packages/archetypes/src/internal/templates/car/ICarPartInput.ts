import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { CarColored } from "./CarColored";
import type { CarDimension } from "./CarDimension";
import type { CarKind } from "./CarKind";
import type { CarModel } from "./CarModel";
import type { CarTyre } from "./CarTyre";
import type { DeepPartial } from "./DeepPartial";
import type { ICarBody } from "./ICarBody";
import type { ICarBuild } from "./ICarBuild";
import type { ICarCockpit } from "./ICarCockpit";

/** Input accepted by {@link declareCarPart}. */
export interface ICarPartInput
  extends Readonly<Partial<Record<CarDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly kind?: CarKind | "own";
  readonly drive?: "left" | "right";
  readonly model?: CarModel | "specimen";
  readonly tyre?: CarTyre;
  readonly body?: ICarBody;
  readonly engine?: boolean;
  readonly cockpit?: ICarCockpit;
  readonly build?: DeepPartial<ICarBuild>;
  readonly measurements?: Readonly<Partial<Record<CarModel, Readonly<Partial<Record<CarDimension, number>>>>>>;
  readonly colors?: Readonly<Partial<Record<CarColored, string>>>;
  readonly drawings?: Readonly<Record<string, import("@automovie/interface").IAutoMoviePartLeaf["drawing"]>>;
}
