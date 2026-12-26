import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

import { bendConstructionPortLoop } from "./bendConstructionPortLoop";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

export function constructionPortAddress(
  loop: IAutoMovieConstructionPortLoop,
  clock: number,
  share: number,
): [number, number] {
  const y0: number = loop.centre.station * 1000;
  const p0: number = loop.centre.phase;
  const a: number = loop.semi.stationMetres * 1000;
  const b: number = loop.semi.phaseRadians;
  const phase: number = p0 + share * loop.sense * b * sinBinary64(clock);
  return [
    y0 +
      share * a * cosBinary64(clock) +
      (loop.bend === undefined ? 0 : bendConstructionPortLoop(loop)(phase)[0]),
    phase,
  ];
}
