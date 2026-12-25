import type { IAutoMovieHumanToothPlacement } from "@automovie/interface";

import type { IHumanDentition } from "../mouth-prior/IHumanDentition";

/** Placed upper and lower dental arches ready for mouth or jaw-rig construction. */
export interface IHumanPlacedDentition {
  readonly dentition: IHumanDentition;
  readonly cant: number;
  readonly edge: [number, number];
  readonly teeth: IAutoMovieHumanToothPlacement[];
  readonly drop: number;
  readonly profile: readonly (readonly [number, number])[];
  readonly start: number;
}
