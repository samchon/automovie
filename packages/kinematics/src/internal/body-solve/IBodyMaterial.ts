import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { FootSole } from "./FootSole";

/** What the measured body adds to its skeleton. */
export interface IBodyMaterial {
  readonly segments: IAutoMovieModelProducts.IHumanSegments;
  readonly soles: Readonly<Record<"leftFoot" | "rightFoot", FootSole>>;
}
