import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedPosture } from "@automovie/interface";

import { ZERO } from "../reference-frames/ZERO";
import { HUMAN_BEARING_AXES } from "./HUMAN_BEARING_AXES";
import { dyadicUnits } from "./dyadicUnits";
import { shareQuadraticTranslation } from "./shareQuadraticTranslation";

/** Compare two placed root translations throughout the same film window. */
export function shareHumanBearingTranslation(
  own: IAutoMovieMotionHumanPreparedPosture.IRigidTranslation,
  theirs: IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined,
): boolean {
  if (theirs === undefined || own.cells.length !== theirs.cells.length)
    return false;
  const opening: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell["minimumJerk"] = own.cells[0].minimumJerk;
  const otherOpening: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell["minimumJerk"] = theirs.cells[0].minimumJerk;
  if (opening === undefined && otherOpening === undefined)
    return own.cells.length === 1 &&
      shareQuadraticTranslation(own.cells[0], theirs.cells[0]);
  if (opening === undefined || otherOpening === undefined) return false;

  const separation: readonly bigint[] = own.cells.length === 1 ? [] : HUMAN_BEARING_AXES.map(
    (axis): bigint => dyadicUnits(opening.position[axis]) - dyadicUnits(otherOpening.position[axis]),
  );
  let moving: boolean = false;
  for (const [i, cell] of own.cells.entries()) {
    const other: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell = theirs.cells[i]!;
    const first: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell["minimumJerk"] = cell.minimumJerk;
    const second: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell["minimumJerk"] = other.minimumJerk;
    if (first === undefined || second === undefined ||
        cell.origin !== other.origin || first.end !== second.end ||
        first.terms.some((term, p): boolean => !AutoMovieCoreVector3.equals(term, second.terms[p]!)))
      return false;
    // Identical moving terms prove fixed separation within the cell. A later
    // cell also needs the same constant separation at its actual opening key.
    if (i !== 0 && HUMAN_BEARING_AXES.some((axis, a): boolean =>
      dyadicUnits(first.position[axis]) - dyadicUnits(second.position[axis]) !== separation[a],
    )) return false;
    moving ||=
      first.terms.some((term): boolean => !AutoMovieCoreVector3.equals(term, ZERO));
  }
  return moving;
}
