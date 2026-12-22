import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";

/**
 * Direction in which the hair of one root grows along the scalp.
 *
 * Hair leaves the crown's whorl on every side, so the field has no other
 * singular point above the chin. One world direction for the whole scalp would
 * end in a bare point at the back of the head.
 *
 * ESTIMATE: the whorl lies 19 degrees behind the vertex, where
 * `launchHumanHair` places it, and turns clockwise seen from above. The turn
 * falls to a third at 20 degrees from the whorl. No measured hair stream
 * supports the turn.
 *
 * @param cranium Head whose half widths normalize the root.
 * @param position Root on the skin, figure metres.
 * @param normal Unit outward skin normal at the root.
 * @returns Unit direction in the skin's tangent plane.
 */
export function aimHumanHairGrowth(
  cranium: Pick<IHumanHairCranium, "breadth" | "centre" | "depth" | "height">,
  position: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const place: AutoMovieVector3Tuple | null = Vector.unit([
    (position[0] - cranium.centre[0]) / cranium.depth,
    (position[1] - cranium.centre[1]) / cranium.height,
    (position[2] - cranium.centre[2]) / cranium.breadth,
  ]);
  if (place === null) throw new Error("A hair root lies at the head's centre.");
  const facing: number = Vector.dot(place, WHORL);
  const swirl: number = SWIRL * Math.exp((facing - 1) / REACH);
  const stream: AutoMovieVector3Tuple = Vector.combine([
    [facing, place],
    [-1, WHORL],
    [swirl, Vector.cross(place, WHORL)],
  ]);
  const grown: AutoMovieVector3Tuple | null = level([
    stream[0] * cranium.depth,
    stream[1] * cranium.height,
    stream[2] * cranium.breadth,
  ], normal);
  if (grown !== null) return grown;
  // The whorl itself has no stream. One of two crossed directions lies off the normal.
  const back: AutoMovieVector3Tuple | null = level([-1, 0, 0], normal);
  return back !== null ? back : level([0, -1, 0], normal)!;
}

/** Unit part of a direction along the skin, or null for a normal direction. */
function level(
  direction: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple | null {
  const along: AutoMovieVector3Tuple = Vector.combine([
    [1, direction],
    [-Vector.dot(direction, normal), normal],
  ]);
  return Math.hypot(...along) <= 1e-6 * Math.hypot(...direction)
    ? null
    : Vector.unit(along);
}

const TILT: number = 19 * Math.PI / 180;

/** Whorl on the head's unit sphere, +X forward and +Y up. */
const WHORL: AutoMovieVector3Tuple = [-Math.sin(TILT), Math.cos(TILT), 0];

/** Turn at the whorl as a multiple of the outward stream. */
const SWIRL: number = 1.2;

/** Fall of the turn over the cosine of the angle from the whorl. */
const REACH: number = 0.06;
