import { AutoMovieEnginePlanarRegion } from "@automovie/engine";
import type { IAutoMovieProfilePoint } from "@automovie/interface";

import type { ITennisRacketHeadResult } from "./ITennisRacketHeadResult";
import type { ITennisStripMesh } from "./ITennisStripMesh";
import { TENNIS_RACKET_HEAD_BOTTOM_STATION } from "./TENNIS_RACKET_HEAD_BOTTOM_STATION";
import { TENNIS_RACKET_HEAD_RIM_STATIONS } from "./TENNIS_RACKET_HEAD_RIM_STATIONS";
import { TENNIS_RACKET_HEAD_RIM_WIDTH } from "./TENNIS_RACKET_HEAD_RIM_WIDTH";
import { TENNIS_RACKET_HEAD_SHOULDER_OFFSET } from "./TENNIS_RACKET_HEAD_SHOULDER_OFFSET";
import { TENNIS_RACKET_HEAD_STRING_GAUGE } from "./TENNIS_RACKET_HEAD_STRING_GAUGE";
import { TENNIS_RACKET_HEAD_STRING_SEAT_DEPTH } from "./TENNIS_RACKET_HEAD_STRING_SEAT_DEPTH";
import { TENNIS_RACKET_HEAD_STRING_SEAT_LENGTH } from "./TENNIS_RACKET_HEAD_STRING_SEAT_LENGTH";
import { appendTennisStrip } from "./appendTennisStrip";
import { createTennisStripMesh } from "./createTennisStripMesh";

/**
 * Build a composite rim with a split throat and a Babolat-style 16 by 19 string
 * bed at the tennis head's local origin. All dimensions are in metres.
 * `gripTop` is the handle's upper end along local Y and `gripRadius` sizes the
 * frame's neck.
 */
export function buildTennisRacketHead(
  width: number,
  length: number,
  thickness: number,
  gripTop: number,
  gripRadius: number,
): ITennisRacketHeadResult {
  const outer: IAutoMovieProfilePoint[] = [];
  const inner: IAutoMovieProfilePoint[] = [];
  const throat: IAutoMovieProfilePoint[] = [];
  const radiusX: number = width / 2 - TENNIS_RACKET_HEAD_RIM_WIDTH;
  const radiusY: number = length / 2 - TENNIS_RACKET_HEAD_RIM_WIDTH;
  const neckHalfWidth: number = Math.sqrt(
    gripRadius ** 2 - (thickness / 2) ** 2,
  );
  const neckBottom: number = gripTop - TENNIS_RACKET_HEAD_RIM_WIDTH / 2;
  for (let i: number = 0; i < TENNIS_RACKET_HEAD_RIM_STATIONS; ++i) {
    const angle: number = (2 * Math.PI * i) / TENNIS_RACKET_HEAD_RIM_STATIONS;
    const x: number = Math.cos(angle);
    const y: number = Math.sin(angle);
    const point: IAutoMovieProfilePoint = {
      x: (x * width) / 2,
      y: (y * length) / 2,
    };
    const fromBottom: number = Math.abs(i - TENNIS_RACKET_HEAD_BOTTOM_STATION);
    if (fromBottom >= TENNIS_RACKET_HEAD_SHOULDER_OFFSET) outer.push(point);
    if (i === TENNIS_RACKET_HEAD_BOTTOM_STATION)
      outer.push(
        { x: -neckHalfWidth, y: neckBottom },
        { x: neckHalfWidth, y: neckBottom },
      );
    if (fromBottom <= TENNIS_RACKET_HEAD_SHOULDER_OFFSET / 2)
      throat.push({ x: point.x, y: point.y - TENNIS_RACKET_HEAD_RIM_WIDTH / 2 });
    inner.push({ x: x * radiusX, y: y * radiusY });
  }
  throat.push(
    { x: neckHalfWidth / 2, y: gripTop + 2 * TENNIS_RACKET_HEAD_RIM_WIDTH },
    { x: -neckHalfWidth / 2, y: gripTop + 2 * TENNIS_RACKET_HEAD_RIM_WIDTH },
  );

  const bed: ITennisStripMesh = createTennisStripMesh();
  const front: number = (thickness - TENNIS_RACKET_HEAD_STRING_GAUGE) / 2;
  for (let i: number = 1; i <= 16; ++i) {
    const t: number = (2 * i) / 17 - 1;
    const x: number = t * radiusX;
    const y: number = Math.sqrt(1 - t * t) * radiusY;
    appendTennisStrip(
      bed,
      [
        { x, y: -y },
        { x, y },
      ],
      TENNIS_RACKET_HEAD_STRING_GAUGE,
      TENNIS_RACKET_HEAD_STRING_GAUGE,
      front - TENNIS_RACKET_HEAD_STRING_GAUGE,
    );
  }
  for (let i: number = 1; i <= 19; ++i) {
    const t: number = (2 * i) / 20 - 1;
    const x: number = Math.sqrt(1 - t * t) * radiusX;
    const y: number = t * radiusY;
    const start: number = bed.positions.length;
    appendTennisStrip(
      bed,
      [
        { x: -x, y },
        { x: -x + TENNIS_RACKET_HEAD_STRING_SEAT_LENGTH, y },
        { x: x - TENNIS_RACKET_HEAD_STRING_SEAT_LENGTH, y },
        { x, y },
      ],
      TENNIS_RACKET_HEAD_STRING_GAUGE,
      TENNIS_RACKET_HEAD_STRING_GAUGE,
      front,
    );
    // Lower the end sections under the rim where the analytic endpoint meets the faceted opening.
    const positions: number[] = bed.positions;
    for (let vertex: number = start; vertex < positions.length; vertex += 3)
      if (Math.abs(positions[vertex]!) === x)
        positions[vertex + 2] = positions[vertex + 2]! - TENNIS_RACKET_HEAD_STRING_SEAT_DEPTH;
  }
  return {
    rim: AutoMovieEnginePlanarRegion.extrude({
      outer,
      holes: [inner, throat],
      depth: thickness,
    }),
    strings: bed,
  };
}
