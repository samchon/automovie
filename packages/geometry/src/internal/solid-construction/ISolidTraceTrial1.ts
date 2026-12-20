import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

/** Result of one first-order (`D1`) host-atlas trial evaluation. */
export interface ISolidTraceTrial1 {
  readonly face: number;
  readonly u: number;
  readonly v: number;
  readonly crossed: boolean;
  readonly jet: ISolidSurfaceJet1;
}
