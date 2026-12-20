import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNativeProjectionPathPlace } from "./humanNativeProjectionPathPlace";
import { humanNativeProjectionPathStraight } from "./humanNativeProjectionPathStraight";

/**
 * Own the original endpoint world metric for one reader lifetime. The native
 * descriptor determines T, L=T-R and the actual axis2; no caller supplies a
 * replacement calibration number. Two Point0 and three station2 attempts are
 * counted at their actual calls. Inputs remain borrowed immutable.
 *
 * @param original Actual original bank descriptor with a native top cap.
 * @param rail Fixed original material rail R, inside that source domain, mm.
 * @returns The one measured D0 and a closure bound to that original identity.
 * @throws An unavailable/malformed original, nonpositive metric or foreign
 *   source.
 */
export function humanNativeProjectionPathPrepare(
  original: IAutoMovieViewPart,
  rail: number,
): IAutoMovieHumanNativeProjectionPath.IProjectionOwner {
  const tip: number = original.stations.at(-1)!;
  const length: number = tip - rail;
  if (
    length <= 0 ||
      rail < original.stations[0]! ||
      original.pole !== "top" && original.pole !== "both"
  )
    throw new Error(
      "Native projection original needs an interior material rail and native top cap",
    );
  let axis2ReadAttempts: number = 0;
  const baseline: IAutoMovieViewAxisJet.IJet = humanNativeProjectionPathStraight(
    original.axis,
    rail,
    tip,
    (): void => {
      axis2ReadAttempts++;
    },
  );
  let point0ReadAttempts: number = 0;
  point0ReadAttempts++;
  const start: AutoMovieVector3Tuple = original.axis.at(rail).origin;
  point0ReadAttempts++;
  const end: AutoMovieVector3Tuple = original.axis.at(tip).origin;
  const projection: number = Math.hypot(
    ...AutoMovieGeometrySolidVector.sub(end, start),
  );
  if (projection === Infinity || projection <= 0)
    throw new Error(
      "Native projection original has no positive endpoint chord",
    );
  return {
    projection,
    calibration: { point0ReadAttempts, axis2ReadAttempts },
    project: (
      originalSource: IAutoMovieViewPart,
      currentQualifiedAxis: IAutoMovieViewAxis.IAxis,
      targetD: number,
      origin: number = rail,
      shift: AutoMovieVector3Tuple = [0, 0, 0],
    ): IAutoMovieHumanNativeProjectionPath.IPrepared => {
      if (originalSource !== original)
        throw new Error(
          "Native projection original source identity mismatch",
        );
      const actual: IAutoMovieViewAxisJet.IJet =
        currentQualifiedAxis === original.axis
          ? baseline
          : humanNativeProjectionPathStraight(currentQualifiedAxis, rail, tip);
      return humanNativeProjectionPathPlace(
        currentQualifiedAxis,
        original,
        targetD / projection,
        origin,
        actual,
        shift,
      );
    },
  };
}
