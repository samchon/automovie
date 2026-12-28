import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { askRigRelations } from "../internal/rig-asking/askRigRelations";
import { divideTotal } from "../internal/rig-asking/divideTotal";

/** Answer what follows from a rig alone, without a motion. */
export namespace AutoMovieKinematicsRigAsking {
  /** A total that several coordinates of one rig share. */
  export interface ITotal {
    /** The rig. */
    readonly rig: IAutoMovieResolvedRig;

    /** The coordinates, with their stated parts. */
    readonly use: Pick<IAutoMovieResolvedCoordinateUse, "coordinates" | "shares">;

    /** The sum of their values, in their unit. */
    readonly total: number;
  }

  /** Request to verify every declared `rig.relations` entry on a resolved rig. */
  export interface IRelationsProps {
    /** The admitted rig. */
    readonly rig: IAutoMovieResolvedRig;

    /** Maximum pose evaluations per relation group; defaults to `1024`. */
    readonly most?: number;
  }

  /** Result for one declared `rig.relations` entry. */
  export interface IRelationAnswer {
    /** Declared relation identifier. */
    readonly id: string;

    /** Whether every pair of the relation holds within its declared tolerance. */
    readonly passed: boolean;

    /** Worst measured violation depth or overhang in metres (`0` when passed). */
    readonly miss: number;

    /** Worst offending pair names `[a, b]`, or `null` when passed or unproven. */
    readonly pair: readonly [string, string] | null;

    /** Missing datum or unproven reason, or `null` when decided. */
    readonly missing: string | null;
  }

  /**
   * Divide a total among the coordinates that share it, in their order.
   *
   * Stated parts divide it. Without them the parts are those with the least sum of the
   * comfort that the rig states, within the ranges, and equal where none states any. The
   * parts always sum to the total, so one that the ranges cannot take goes beyond them.
   */
  export function divide({ rig, use, total }: ITotal): readonly number[] {
    return divideTotal(rig, use, total);
  }

  /**
   * Prove every `apart`, `inside` and `covered` relation declared on a resolved rig over its
   * admitted coordinate ranges (or at rest when no coordinate moves the relation).
   */
  export function askRelations({
    rig,
    most,
  }: IRelationsProps): IAutoMovieStagingResult<
    readonly IRelationAnswer[],
    readonly IRelationAnswer[]
  > {
    return askRigRelations(rig, most);
  }
}
