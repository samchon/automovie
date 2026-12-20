import type { IAutoMovieBodyMeasure, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

export interface IClockFacts {
  readonly measures: readonly { actor: string; name: keyof IAutoMovieBodyMeasure; value: number }[];
  readonly stations: readonly { id: string; site?: string; frame: Frame }[];
}
