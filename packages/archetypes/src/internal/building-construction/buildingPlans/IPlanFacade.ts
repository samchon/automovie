import type { IRegion } from "./IRegion";

/** The `kind: "facade"` variant of `IPlan`. */
export interface IPlanFacade {
  readonly kind: "facade";
  readonly region: IRegion;
  readonly height: number;
  readonly color: string;
}
