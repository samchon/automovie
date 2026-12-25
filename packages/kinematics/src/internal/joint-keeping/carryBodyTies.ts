import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { missesOf } from "../finding-placing/missesOf";

type ITieState = AutoMovieGeometryRigRoomOperations.ITieState;

/**
 * What the ties of a body remember where its coordinates have some values.
 *
 * @param before What they remembered before, or `null` where the body begins.
 */
export function carryBodyTies(
  { rig }: Pick<IAutoMovieResolvedBody, "rig">,
  before: readonly ITieState[] | null,
  values: ArrayLike<number>,
  tolerance: IAutoMovieTolerance,
): readonly ITieState[] {
  return AutoMovieGeometryRigRoomOperations.carryTies(
    rig,
    before,
    values,
    missesOf(rig, tolerance),
  );
}
