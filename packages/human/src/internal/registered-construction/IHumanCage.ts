import type { IHumanCageSurface } from "./IHumanCageSurface";
import type { IHumanCageTape } from "./IHumanCageTape";
import type { IHumanCageVertex } from "./IHumanCageVertex";

export interface IHumanCage {
  readonly vertices: IHumanCageVertex[];
  readonly faces: number[][];
  readonly loops: Map<string, number[]>;
  readonly tapes: Map<string, IHumanCageTape>;
  /** Per-build surface lookup owned by the caller to avoid rebuilding duplicate lofts. */
  readonly surfaces?: Map<string, IHumanCageSurface>;
  /** Transverse interpolation rows, in dependency order, for fitted seams. */
  spans?: Map<number, readonly (readonly [vertex: number, weight: number])[]>;
  /** Measured seat, high hip and waist, with their intervening rings. */
  hip?: { rows: number[][]; middle: number };
}
