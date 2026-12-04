import { AutoMovieEngineLoftChain, AutoMovieEngineLoftParameter } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanNeckSurface, IAutoMovieLoftChain, IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { scaled } from "./scaled";

export function section(
  chain: IAutoMovieLoftChain,
  station: number,
  requestedHeight: number,
  phases: readonly number[],
  scale: number,
): IAutoMovieHumanNeckSurface.ISection {
  const points: AutoMovieVector3Tuple[] = AutoMovieEngineLoftChain.ring(
    chain,
    station,
    phases,
  );
  const dense: AutoMovieVector3Tuple[] = AutoMovieEngineLoftChain.ring(
    chain,
    station,
    MEASURE_PHASES,
  );
  let circumference: number = 0;
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < dense.length; ++i) {
    const point: AutoMovieVector3Tuple = dense[i]!;
    const next: AutoMovieVector3Tuple = dense[(i + 1) % dense.length]!;
    circumference += Math.hypot(
      next[0] - point[0],
      next[1] - point[1],
      next[2] - point[2],
    );
    minX = Math.min(minX, point[0]);
    maxX = Math.max(maxX, point[0]);
    minZ = Math.min(minZ, point[2]);
    maxZ = Math.max(maxZ, point[2]);
  }
  const frame: IAutoMovieLoftSectionFrame = AutoMovieEngineLoftChain.frame(
    chain,
    station,
  );
  return {
    chain: chain.name,
    stationMm: station,
    requestedHeight: requestedHeight * scale,
    centre: scaled(AutoMovieEngineLoftChain.axis(chain, station), scale),
    frame: {
      origin: scaled(frame.origin, scale),
      u: [...frame.u],
      v: [...frame.v],
    },
    points: points.map(
      (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        scaled(point, scale),
    ),
    sourcePhases: [...phases],
    displayCoordinates: AutoMovieEngineLoftParameter.phases(
      "arclength",
      AutoMovieEngineLoftChain.local(chain, station, points),
    ),
    circumference: circumference * scale,
    breadth: (maxZ - minZ) * scale,
    depth: (maxX - minX) * scale,
  };
}

/*
 * Existing landmark/perimeter sampling density, independent of display LOD.
 */
const MEASURE_PHASES: number[] = Array.from(
  { length: 256 },
  (_: unknown, i: number): number => (2 * Math.PI * i) / 256,
);
