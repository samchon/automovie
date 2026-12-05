import type { IAutoMovieConicArc, IAutoMovieConicHermite, IAutoMovieConicHermiteField, IAutoMoviePolarSector } from "@automovie/interface";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

import { logSum } from "./logSum";
import { direction } from "./direction";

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
    direction(AutoMovieEngineConicFieldJet.NUMBER, patch, reading, position);
  let logCurvature: number;
  if (position === "first") logCurvature = Math.log(patch.curvature);
  else if (position === "last")
    logCurvature =
      Math.log(2 / 3) +
      Math.log(patch.weights[3]!) +
      Math.log(patch.weights[1]!) -
      2 * Math.log(patch.weights[2]!) +
      Math.log(patch.deficit) +
      Math.log(patch.height) +
      Math.log(patch.points[1]![1]) +
      Math.log(patch.points[2]![0]) -
      3 * directionValue.logSpeed;
  else {
    const area: number =
      Math.log(patch.deficit) +
      Math.log(patch.height) +
      Math.log(patch.points[1]![1]);
    const small: number = Math.log(patch.points[2]![0]);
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
          Math.log((j - i) * (k - i) * (k - j)) +
          area +
          (missing === 0 || missing === 3 ? small : 0),
      );
    }
    logCurvature =
      logSum(AutoMovieEngineConicFieldJet.NUMBER, determinants) -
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

/**
 * Read polar slope and second derivative from direction and log curvature.
 *
 * Null where the tangent does not advance in phase.
 */
function polarGeometry(
  point: readonly [number, number],
  tangent: readonly [number, number],
  curvature: number,
): IAutoMoviePolarSector.Jet | null {
  const rho: number = Math.hypot(...point);
  const dot: number =
    (point[0] / rho) * tangent[0] + (point[1] / rho) * tangent[1];
  const cross: number =
    (point[0] / rho) * tangent[1] - (point[1] / rho) * tangent[0];
  if (cross <= 0) return null;
  const ratio: number = dot / cross;
  return [
    rho,
    rho * ratio,
    rho *
      (1 +
        2 * ratio * ratio -
        Math.exp(curvature + Math.log(rho)) * (1 + ratio * ratio) ** 1.5),
  ];
}
