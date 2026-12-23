import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHead } from "./IHumanHead";

const DETAIL: number = 1.4;
const POINTS: number = 14;
/**
 * The opening as shares of the wing's distance from the midline: its middle,
 * half its length and half its breadth. Its middle lies the given share of the
 * way from the wing to the tip, and its front end turns to the midline.
 * ESTIMATE: read on one woman.
 */
const MIDDLE: number = 0.49;
const LONG: number = 0.37;
const WIDE: number = 0.2;
const AHEAD: number = 0.42;
const TURN: number = 27 * Math.PI / 180;
/** Sketches of the passage: height over the root of the nose as a share of the wing's distance, and size against the opening. */
const PASSAGE: readonly (readonly [up: number, size: number])[] = [[-0.04, 1.05], [0.12, 1], [0.28, 0.92], [0.5, 0.78], [0.7, 0.55]];
const START: number = -0.12;
const END: number = 0.8;
/** The passage goes this far back for its way up. */
const SLANT: number = 0.35;

/** Draw the passage of the left nostril from below the nose up into it. */
export function drawHumanNostril({ landmarks: { alare, pronasale, subnasale } }: IHumanHead): AutoMovieGeometryLoftAssembly.ISketch {
  const wing: number = alare[0];
  const middle = (up: number): AutoMovieVector3Tuple =>
    [MIDDLE * wing, subnasale[1] + up * wing, alare[2] + AHEAD * (pronasale[2] - alare[2]) - SLANT * up * wing];
  const along: AutoMovieVector3Tuple = [-Math.sin(TURN), 0, Math.cos(TURN)];
  const across: AutoMovieVector3Tuple = [Math.cos(TURN), 0, Math.sin(TURN)];
  return {
    detail: DETAIL, start: middle(START), end: middle(END),
    rows: PASSAGE.map(([up, size]) => Array.from({ length: POINTS }, (_, i): AutoMovieVector3Tuple => {
      const turn: number = 2 * Math.PI * i / POINTS;
      return V.combine([
        [1, middle(up)], [size * LONG * wing * Math.cos(turn), along], [size * WIDE * wing * Math.sin(turn), across],
      ]);
    })),
  };
}
