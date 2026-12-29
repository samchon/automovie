import type { ILoftComposition } from "../loft-solid/ILoftComposition";

/**
 * Certified clear axial run of a single placed loft part that is strictly
 * separated from all other parts, cuts, blends, gaps, folds, partial shares,
 * distant sheets of the same solid, and (when symmetric) the mirror plane.
 */
export interface ILoftClearRun {
  /** Occurrence index in `placed`. */
  readonly owner: number;
  readonly part: ILoftComposition.IPart;
  readonly open: boolean;
  readonly wide: number;
  readonly rings: number;
  readonly first: number;
  /** Inclusive ring range of the entire certified clear band (including overlap). */
  readonly rStart: number;
  readonly rEnd: number;
  /** Inclusive ring range of the interior core (reserving sacrificial DC overlaps). */
  readonly rCoreStart: number;
  readonly rCoreEnd: number;
  /** Axial chart station interval of the interior core. */
  readonly coreStationMin: number;
  readonly coreStationMax: number;
  /** Transverse cut stations inside the lower and upper overlap bands. */
  readonly lowerCutStation: number;
  readonly upperCutStation: number;
  /** World-space AABB of `[rCoreStart .. rCoreEnd]`. */
  readonly coreBox: readonly [number, number, number, number, number, number];
  /** World-space AABB of `[rStart .. rEnd]`. */
  readonly clearBox: readonly [number, number, number, number, number, number];
  /** Whether outward triangles on the grid require reversed winding in world space. */
  readonly reverseWinding: boolean;
  /**
   * Returns `true` only when every triangle of `part.solid` overlapping the
   * query cell's expanded reach lies strictly inside `[rCoreStart + 1 .. rCoreEnd - 1]`.
   */
  readonly canSkipCell: (
    cx: number,
    cy: number,
    cz: number,
    cellSide: number,
    unit: number,
  ) => boolean;
}
