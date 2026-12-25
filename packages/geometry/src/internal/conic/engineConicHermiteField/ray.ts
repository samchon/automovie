import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";
import type { IAutoMovieConicHermiteField } from "../../../geometry/curve/IAutoMovieConicHermiteField";
import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { direction } from "./direction";
import { logSum } from "./logSum";
import { polarGeometry } from "./polarGeometry";
import { logBinary64 } from "../../binary64/binary64Operations";

/**
 * Read the numeric phase geometry of a shared projective reading.
 *
 * Returns `null` where the tangent does not advance in phase.
 */
export function ray(
  patch: IAutoMovieConicHermite.IPatch,
  reading: IAutoMovieConicHermiteField.IProjective<number>,
  clock: number | null,
  position: "first" | "interior" | "last",
): IAutoMovieConicArc.IRay | null {
  const directionValue: IAutoMovieConicHermiteField.IDirection<number> =
    direction(NUMBER, patch, reading, position);
  let logCurvature: number;
  if (position === "first") logCurvature = logBinary64(patch.curvature);
  else if (position === "last")
    logCurvature =
      logBinary64(2 / 3) +
      logBinary64(patch.weights[3]!) +
      logBinary64(patch.weights[1]!) -
      2 * logBinary64(patch.weights[2]!) +
      logBinary64(patch.deficit) +
      logBinary64(patch.height) +
      logBinary64(patch.points[1]![1]) +
      logBinary64(patch.points[2]![0]) -
      3 * directionValue.logSpeed;
  else {
    const area: number =
      logBinary64(patch.deficit) +
      logBinary64(patch.height) +
      logBinary64(patch.points[1]![1]);
    const small: number = logBinary64(patch.points[2]![0]);
    const determinants: number[] = [];
    for (let missing: number = 0; missing < 4; missing++) {
      const indices: number[] = [0, 1, 2, 3].filter(
        (i: number): boolean => i !== missing,
      );
      const i: number = indices[0]!;
      const j: number = indices[1]!;
      const k: number = indices[2]!;
      determinants.push(
        reading.logs[i]! +
          reading.logs[j]! +
          reading.logs[k]! +
          logBinary64((j - i) * (k - i) * (k - j)) +
          area +
          (missing === 0 || missing === 3 ? small : 0),
      );
    }
    logCurvature =
      logSum(NUMBER, determinants) -
      3 * directionValue.logSpeed;
  }
  const radial: IAutoMoviePolarSector.Jet | null =
    position === "first"
      ? [
          patch.extent,
          0,
          patch.extent - patch.curvature * patch.extent * patch.extent,
        ]
      : polarGeometry(reading.point, directionValue.tangent, logCurvature);
  if (radial === null) return null;

  return {
    point: reading.point,
    tangent: directionValue.tangent,
    radial,
    logCurvature,
    native: null,
    clock,
    position,
    reverse: false,
  };
}
