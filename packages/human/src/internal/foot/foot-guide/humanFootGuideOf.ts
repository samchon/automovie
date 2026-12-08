import {
  AutoMovieEngineSeamStation,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootGuide,
  IAutoMovieHumanFootWebLine,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanFootFanPlane } from "../foot-fan/humanFootFanPlane";
import { humanFootFanStation } from "../foot-fan/humanFootFanStation";
import { humanFootGuideSmoothingOf } from "../foot-guide-smoothing/humanFootGuideSmoothingOf";

/**
 * A guide through world knots.
 *
 * @param frame The foot's frame; the last knot is put on its ankle ring.
 * @param line The web line.
 * @param knots World points from the toes back and up to the ring, at least two.
 */
export function humanFootGuideOf(
  frame: IAutoMovieHumanFootFrame.IFrame,
  line: IAutoMovieHumanFootWebLine.IWebLine,
  knots: readonly AutoMovieVector3Tuple[],
): IAutoMovieHumanFootGuide.IGuide {
  // The last knot stands on the ankle ring.
  const list: AutoMovieVector3Tuple[] = knots.map(
    (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [...p],
  );
  const top: AutoMovieVector3Tuple = list[list.length - 1]!;
  list[list.length - 1] = [top[0], frame.ring, top[2]];

  // Each knot read as its station and its place in that station's plane.
  const read: IKnot[] = list.map((p: AutoMovieVector3Tuple): IKnot => {
    const station: number = humanFootFanStation(line, p);
    const f: IAutoMovieLoftSectionFrame = humanFootFanPlane(
      line,
      station,
    );
    const r: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      p,
      f.origin,
    );

    return {
      station,
      across: AutoMovieEngineSolidVector.dot(r, f.v),
      up: AutoMovieEngineSolidVector.dot(r, f.u),
    };
  });

  // A knot behind a plane its predecessor already passed would turn the
  // guide back within planes it has crossed; the guide keeps the first.
  const kept: IKnot[] = [];
  for (const q of read)
    if (
      kept.length === 0 ||
      q.station > kept[kept.length - 1]!.station + MIN_GAP
    )
      kept.push(q);
  const t: number[] = kept.map((q: IKnot): number => q.station);

  // The knots' places smoothed to their own scatter, the ends held on the
  // rings (`AutoMovieHumanFootGuideSmoothing`).
  const values: number[][] = humanFootGuideSmoothingOf(
    t,
    kept.map((q: IKnot): number[] => [q.across, q.up]),
  );
  const curvatures: number[][] = AutoMovieEngineSeamStation.curvatures(
    t,
    values,
  );
  const slopes: number[][] = AutoMovieEngineSeamStation.slopes(
    t,
    values,
    curvatures,
  );

  return { stations: t, values, slopes, curvatures };
}

/**
 * A knot as the guide reads it.
 */
interface IKnot {
  /**
   * The station of the fan's plane through the knot.
   */
  station: number;

  /**
   * The knot along that plane's `v` axis from the fan's shared point, mm.
   */
  across: number;

  /**
   * The knot along that plane's `u` axis from the fan's shared point, mm.
   */
  up: number;
}

/**
 * Least station between kept knots, mm. A convention: closer knots would leave
 * the spline's interval too short to carry their places' difference without a
 * spike.
 */
const MIN_GAP: number = 0.5;
