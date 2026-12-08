import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanCrotchBinding,
} from "@automovie/interface";

/**
 * Place a leg's release below the crotch.
 *
 * @param hip The hip's centre, metres.
 * @param along The thigh's unit direction.
 * @param crotch The crotch's height, metres.
 * @param length The thigh's length, metres.
 * @param knee The knee ramp's half, metres.
 * @param ramp The hip ramp's half, metres.
 * @param least The release's least half, metres.
 * @returns The release.
 */
export function humanCrotchBindingRelease(
  hip: AutoMovieVector3Tuple,
  along: AutoMovieVector3Tuple,
  crotch: number,
  length: number,
  knee: number,
  ramp: number,
  least: number,
): IAutoMovieHumanCrotchBinding.IRelease {
  // The crotch's distance down the thigh from the hip's centre, metres; the
  // release starts there (`below + half` is its middle) and its full width
  // fits between the crotch and the knee ramp's start (derived).
  const r: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    [hip[0], crotch, 0],
    hip,
  );
  const below: number = r[0] * along[0] + r[1] * along[1] + r[2] * along[2];
  const room: number = (length - below - knee) / 2;
  const half: number = Math.max(least, Math.min(ramp, room));
  return {
    at: AutoMovieEngineSolidVector.add(
      hip,
      AutoMovieEngineSolidVector.scale(along, below + half),
    ),
    half,
  };
}
