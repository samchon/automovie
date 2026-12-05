import { AutoMovieEngineVector3 } from "@automovie/engine";

import { type IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeLariat } from "../../sport/AutoMovieArchetypeLariat";

/**
 * Lay the standing part of a caught lariat between its two held ends, the horn
 * (or the hand) and the catch on the animal: straight and tensioned once the
 * ends are as far apart as the rope is long, sagging in a parabola of the same
 * length when they are closer.
 */
export function standingLariatArchetype(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  length: number,
  segments: number = AutoMovieArchetypeLariat.SEGMENTS,
): AutoMovieArchetypeLariat.IStanding {
  const chord: number = AutoMovieEngineVector3.distance(from, to);
  const taut: boolean = chord >= length;
  const sag: number =
    taut || chord === 0 ? 0 : Math.sqrt((3 * chord * (length - chord)) / 8);
  const points: IAutoMovieVector3[] = [];
  const line: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from, to);
  for (let k: number = 0; k <= segments; ++k) {
    const u: number = k / segments;
    points.push(
      AutoMovieEngineVector3.add(line(u), {
        x: 0,
        y: -4 * sag * u * (1 - u),
        z: 0,
      }),
    );
  }
  return { points, taut, sag };
}
