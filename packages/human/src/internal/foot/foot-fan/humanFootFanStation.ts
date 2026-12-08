import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootWebLine,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanFootFanPlane } from "./humanFootFanPlane";
import { humanFootFanWindow } from "./humanFootFanWindow";

/** The station of the plane through a point. */
export function humanFootFanStation(
  line: IAutoMovieHumanFootWebLine.IWebLine,
  p: AutoMovieVector3Tuple,
): number {
  const r: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    p,
    line.origin,
  );
  const b: number = AutoMovieEngineSolidVector.dot(r, line.back);

  // Outside the window the planes are the switch's, read directly.
  const direct: number =
    b < 0
      ? line.square * (1 - Math.atan2(-b, -AutoMovieEngineSolidVector.dot(r, line.lateral)) / line.yaw)
      : line.square + line.turnLever * Math.atan2(b, -r[1]);
  const w: number = humanFootFanWindow(line);
  if (direct <= line.square - w || direct >= line.square + w) return direct;

  // Inside it, the side of the plane a point is on changes once.
  function side(s: number): number {
    const f: IAutoMovieLoftSectionFrame = humanFootFanPlane(line, s);
    return AutoMovieEngineSolidVector.dot(
      r,
      AutoMovieEngineSolidVector.cross(f.u, f.v),
    );
  }
  let lo: number = line.square - w;
  let hi: number = line.square + w;
  const sign: number = Math.sign(side(lo));
  for (let i: number = 0; i < BISECTIONS; i++) {
    const m: number = 0.5 * (lo + hi);
    if (Math.sign(side(m)) === sign) lo = m;
    else hi = m;
  }

  return 0.5 * (lo + hi);
}

/**
 * Bisections that close a station inside the hand-over window.
 */
const BISECTIONS: number = 44;
