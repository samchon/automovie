import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedRig,
  IAutoMovieStagedMotion,
  IAutoMovieTolerance,
} from "@automovie/interface";

import * as missesOfModule from "../internal/finding-placing/missesOf";
import type * as iLockChange from "../internal/joint-keeping/ILockChange";
import type * as iTieChange from "../internal/joint-keeping/ITieChange";
import { carryBodyTies } from "../internal/joint-keeping/carryBodyTies";
import { coordinatesAt } from "../internal/joint-keeping/coordinatesAt";

/** Carry the state of the ties of a rig along a movement. */
export namespace AutoMovieKinematicsTieCarrying {
  /** A second at which the condition of a lock begins or ceases to hold. */
  export type ILockChange = iLockChange.ILockChange;

  /** A second at which ties between the coordinates of a body engage, let go or turn back. */
  export type ITieChange = iTieChange.ITieChange;

  /**
   * What the ties of a body remember where its coordinates have some values.
   *
   * @param before What they remembered before, or `null` where the body begins.
   */
  export function carry(
    body: Pick<IAutoMovieResolvedBody, "rig">,
    before: readonly AutoMovieGeometryRigRoomOperations.ITieState[] | null,
    values: ArrayLike<number>,
    tolerance: IAutoMovieTolerance,
  ): readonly AutoMovieGeometryRigRoomOperations.ITieState[] {
    return carryBodyTies(body, before, values, tolerance);
  }

  /** The value of each coordinate of a body at a second of a motion, as seen from one side. */
  export function valuesAt(
    motion: Pick<IAutoMovieStagedMotion, "bodies" | "curves">,
    body: number,
    second: number,
    side: AutoMovieCompilerSide,
  ): Float64Array {
    return coordinatesAt(motion, body, second, side);
  }

  /** By how much each coordinate of a rig may miss a bound and still count as there, in its own unit. */
  export function missesOf(
    rig: IAutoMovieResolvedRig,
    tolerance: IAutoMovieTolerance,
  ): Float64Array {
    return missesOfModule.missesOf(rig, tolerance);
  }
}
