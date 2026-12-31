import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { Colored } from "./Colored";
import type { DeepPartial } from "./DeepPartial";
import type { E } from "./E";
import type { FormDimension } from "./FormDimension";
import type { IHelicopterBuild } from "./IHelicopterBuild";

export interface IHelicopterPartInput extends Readonly<Partial<Record<FormDimension, number>>> {
  readonly sizes?: "published" | "specimen";
  readonly length?: E;
  readonly width?: E;
  readonly height?: E;
  readonly rotor?: E;
  readonly tailRotor?: E;
  readonly mass?: E;
  readonly form?: Readonly<Partial<Record<FormDimension, number>>>;
  readonly build?: DeepPartial<IHelicopterBuild>;
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
