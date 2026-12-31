import type { IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import type { CarDimension } from "./CarDimension";
import type { CarKind } from "./CarKind";

export interface ICarModels {
  readonly figures: Readonly<Record<CarKind, Readonly<Partial<Record<string, Readonly<Partial<Record<CarDimension, number>>>>>>>>;
  readonly ranges: Readonly<Partial<Record<string, Readonly<Partial<Record<CarDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>>>;
  readonly tyres: Readonly<Partial<Record<string, Readonly<Record<string, Readonly<Partial<Record<CarDimension, number>>>>>>>>;
}
