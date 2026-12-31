import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IManifoldVertexSample } from "./IManifoldVertexSample";
import { mixPoint } from "./mixPoint";
import type { readHumanWeb } from "./readHumanWeb";
import { traceHumanWebCut } from "./traceHumanWebCut";

/**
 * Start between the section of solid palm or ball and the free gap.
 * Offset the two shoulders of the web in the section's thickness
 * direction. Each fibre spans the full interval from tissue to air.
 */
export function seedWeb(
  builder: HumanQuadManifoldBuilder,
  web: ReturnType<typeof readHumanWeb>,
  top: AutoMovieVector3Tuple,
  bottom: AutoMovieVector3Tuple,
  t: number,
  owner: number,
  station: number,
  cut?: ReturnType<typeof traceHumanWebCut>,
): IManifoldVertexSample {
  const floor = cut?.sample(top, bottom, t);
  if (floor) return floor;
  const root = mixPoint(top, bottom, t);
  if (!web) return { pos: root, owner, station, share: 0.5 };
  const center = mixPoint(top, bottom, 0.5);
  const outside: AutoMovieVector3Tuple = [
    web.point[0] + (root[0] - center[0]),
    web.point[1] + (root[1] - center[1]),
    web.point[2] + (root[2] - center[2]),
  ];
  // A thick ball can obscure one shoulder even when the centre
  // already clears. Fan that ray into the same exposed web interval.
  const air = t === 0.5 || builder.clearsWeb(outside) ? outside : web.point;
  const shift: AutoMovieVector3Tuple = [
    (air[0] - root[0]) / 2,
    (air[1] - root[1]) / 2,
    (air[2] - root[2]) / 2,
  ];
  return {
    pos: [root[0] + shift[0], root[1] + shift[1], root[2] + shift[2]],
    owner, station, share: 0.5, webFibre: shift,
  };
}
