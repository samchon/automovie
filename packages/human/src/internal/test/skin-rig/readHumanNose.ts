import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanNose } from "../../profile-loft/face/IHumanNose";
import { drawHumanNose } from "../../profile-loft/face/drawHumanNose";

/** Radius of the valley between two bodies of a nose as a share of half its width, as `HUMAN_SKIN_ASSEMBLY` states it. */
const VALLEY: number = 0.3;

/**
 * Read the bodies of a nose on the left side with the round valleys in which the skin joins them.
 *
 * @returns `body` is the distance of a place from them, less than nothing in one of them. `side` is how far aside the nose reaches at
 *   shares of its length ahead of the subnasale and over the underside.
 */
export function readHumanNose(nose: IHumanNose): { readonly body: (at: AutoMovieVector3Tuple) => number; readonly side: (ahead: number, over: number) => number } {
  const bodies = Object.values(drawHumanNose(nose)).map((sketch) => AutoMovieGeometryLoftAssembly.prepareDistance(sketch)!);
  const round: number = VALLEY * nose.half;
  const body = (at: AutoMovieVector3Tuple): number => {
    const [first, second] = bodies.map((one) => one(at)).sort((a, b) => a - b) as [number, number];
    // A ball of that radius rests on both skins.
    return first < round && second < round ? Math.min(first, round - AutoMovieGeometryMath.hypot(round - first, round - second)) : first;
  };
  return {
    body,
    side: (ahead, over) => {
      const at = (left: number): number => body(nose.place(left, ahead * nose.long, -over * nose.long));
      let left: number = nose.half + 4;
      while (left > 0.25 && at(left - 0.25) > 0) left -= 0.25;
      return left > 0.25 ? AutoMovieGeometryMath.bracketedRoot(at, left - 0.25, left, 0.01) : 0;
    },
  };
}
