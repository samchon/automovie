import type { ILoftComposition } from "./ILoftComposition";

/** A skin at a point, with what every gap beside it asks for. */
export interface ILoftGapSkin {
  readonly reading: ILoftComposition.IReading;

  /** Cell of the finest part that shapes it there. */
  readonly cell: number;

  /** Direction in which its distance grows. Null until a skin close to it asks for it. */
  slope: readonly [number, number, number] | null;
}
