import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AircraftColored } from "./AircraftColored";
import type { AircraftFormDimension } from "./AircraftFormDimension";
import type { DeepPartial } from "./DeepPartial";
import type { E } from "./E";
import type { IAircraftBuild } from "./IAircraftBuild";

export interface IAircraftPartInput extends Readonly<Partial<Record<AircraftFormDimension, number>>> {
  readonly sizes?: "published" | "specimen";
  readonly length?: E;
  readonly span?: E;
  readonly height?: E;
  readonly wingArea?: E;
  readonly mass?: E;
  readonly form?: Readonly<Partial<Record<AircraftFormDimension, number>>>;
  readonly build?: DeepPartial<IAircraftBuild>;
  readonly colors?: Readonly<Partial<Record<AircraftColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
