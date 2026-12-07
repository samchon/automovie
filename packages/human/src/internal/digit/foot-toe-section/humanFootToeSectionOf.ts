import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanFootArc,
  IAutoMovieHumanFootSectors,
} from "@automovie/interface";

import { HUMAN_FOOT_ARC_TOE } from "../../foot/foot-arc/HUMAN_FOOT_ARC_TOE";
import { humanFootArcPieces } from "../../foot/foot-arc/humanFootArcPieces";
import { HUMAN_FOOT_GEOMETRY_TWO_PI } from "../../foot/foot-geometry/HUMAN_FOOT_GEOMETRY_TWO_PI";
import { humanFootJunctionCurvature } from "../../foot/foot-junction/humanFootJunctionCurvature";
import { humanFootSectorsJoin } from "../../foot/foot-sectors/humanFootSectorsJoin";
import { humanFootSectorsPiece } from "../../foot/foot-sectors/humanFootSectorsPiece";

/** `[across, up]` points of a section of half breadth `w` and half depths `hd` up and `hp` down. */
export function humanFootToeSectionOf(
  w: number,
  hd: number,
  hp: number,
  count: number,
): AutoMovieVector2Tuple[] {
  const D: AutoMovieVector2Tuple = [0, hd];
  const R: AutoMovieVector2Tuple = [w, 0];
  const P: AutoMovieVector2Tuple = [0, -hp];
  const Lm: AutoMovieVector2Tuple = [-w, 0];
  function jet(
    p: AutoMovieVector2Tuple,
    t: AutoMovieVector2Tuple,
    n: AutoMovieVector2Tuple[],
  ): IAutoMovieHumanFootArc.IJet {
    return ({
      point: p,
      tangent: t,
      curvature: humanFootJunctionCurvature(p, t, n),
    });
  }
  const jD: IAutoMovieHumanFootArc.IJet = jet(D, [1, 0], [R, Lm]);
  const jR: IAutoMovieHumanFootArc.IJet = jet(R, [0, -1], [D, P]);
  const jP: IAutoMovieHumanFootArc.IJet = jet(P, [-1, 0], [R, Lm]);
  const jL: IAutoMovieHumanFootArc.IJet = jet(Lm, [0, 1], [P, D]);
  const sectors: IAutoMovieHumanFootSectors.ISectors =
    humanFootSectorsJoin(
      humanFootArcPieces(
        HUMAN_FOOT_ARC_TOE,
        { dorsal: jD, lateral: jR, plantar: jP, medial: jL },
        POINTS,
      ).map(humanFootSectorsPiece),
      [count / 4, count / 4, count / 4, count / 4],
    );

  return Array.from(
    { length: count },
    (_: unknown, m: number): AutoMovieVector2Tuple =>
      sectors.at((HUMAN_FOOT_GEOMETRY_TWO_PI * m) / count),
  );
}

/**
 * Points of each piece before resampling.
 */
const POINTS: number = 64;
