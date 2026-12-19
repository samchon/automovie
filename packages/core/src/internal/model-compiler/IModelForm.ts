import type {
  IAutoMovieGeometry,
  IAutoMovieModelAnchor,
  IAutoMovieMotionBranch,
  IAutoMovieRigidTransform,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import type { IModelCompilation } from "./IModelCompilation";
import type { IModelSolid } from "./IModelSolid";
import type { IModelGrowth } from "./plants/IModelGrowth";
import type { IModelLimb } from "./shapes/IModelLimb";

/**
 * A part's shape in its own frame, shared by every part of equal shape.
 *
 * Function-valued capabilities are generating laws, not hidden storage. Every
 * input one captures must be represented in either the form's measured
 * geometric payload or the content key under which the form is cached, and
 * none may retain a computed result after returning it. A caller that needs
 * reuse keeps that result in its own bounded or compilation-lived store.
 * Cache cost counts only deterministic geometric payload bytes; booleans,
 * strings, object keys and control records such as `loose` and `stem` stay
 * outside that accounting even when they are part of the content key.
 */
export interface IModelForm {
  /** The convex solids, in the order the part publishes them. */
  readonly solids: readonly IModelSolid[];

  /** What a shape without solids draws. */
  readonly drawn: IAutoMovieGeometry | null;

  /** Compiles the surface stations are read on. */
  readonly surface: (() => IAutoMovieSweepSurface) | null;

  /**
   * Length from the first anchor of a straight bar to its second, metres, along
   * the bar's Y and centred on its origin. Absent on every other shape.
   */
  readonly run?: number;

  /** Radius of a round straight bar, metres. Absent on every other shape. */
  readonly radius?: number;

  /**
   * Computes the frame of a station on a shape that has no swept surface and is
   * no bare straight bar.
   */
  readonly station?: (
    station: IAutoMovieModelAnchor.IStation,
  ) => IAutoMovieRigidTransform;

  /** Computes a limb beside one of an extrusion's holes. */
  readonly limb?: (limb: IAutoMovieModelAnchor.ILimb) => IModelLimb;

  /** The beam each blade of a `foliage` with a stem turns on. */
  readonly stem?: IAutoMovieMotionBranch;

  /** The limbs and stretch of a `growth`, for the leaves its twigs bear. */
  readonly growth?: IModelGrowth;

  /** The numbers of the solids that leave the part one by one when it breaks. */
  readonly loose?: readonly number[];

  /** The nested model of an `assembly`. */
  readonly nested: IModelCompilation | null;
}
