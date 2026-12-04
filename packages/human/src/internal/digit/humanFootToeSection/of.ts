import type { AutoMovieVector2Tuple, IAutoMovieHumanFootArc, IAutoMovieHumanFootSectors } from "@automovie/interface";
import { AutoMovieHumanFootArc } from "../../../generation/AutoMovieHumanFootArc";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";
import { AutoMovieHumanFootJunction } from "../../../generation/AutoMovieHumanFootJunction";
import { AutoMovieHumanFootSectors } from "../../../generation/AutoMovieHumanFootSectors";

export function of(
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
      curvature: AutoMovieHumanFootJunction.curvature(p, t, n),
    });
  }
  const jD: IAutoMovieHumanFootArc.IJet = jet(D, [1, 0], [R, Lm]);
  const jR: IAutoMovieHumanFootArc.IJet = jet(R, [0, -1], [D, P]);
  const jP: IAutoMovieHumanFootArc.IJet = jet(P, [-1, 0], [R, Lm]);
  const jL: IAutoMovieHumanFootArc.IJet = jet(Lm, [0, 1], [P, D]);
  const sectors: IAutoMovieHumanFootSectors.ISectors =
    AutoMovieHumanFootSectors.join(
      AutoMovieHumanFootArc.pieces(
        AutoMovieHumanFootArc.TOE,
        { dorsal: jD, lateral: jR, plantar: jP, medial: jL },
        POINTS,
      ).map(AutoMovieHumanFootSectors.piece),
      [count / 4, count / 4, count / 4, count / 4],
    );

  return Array.from(
    { length: count },
    (_: unknown, m: number): AutoMovieVector2Tuple =>
      sectors.at((AutoMovieHumanFootGeometry.TWO_PI * m) / count),
  );
}

/*
 * Points of each piece before resampling.
 */
const POINTS: number = 64;
