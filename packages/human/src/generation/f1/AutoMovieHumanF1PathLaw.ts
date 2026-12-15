import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
} from "@automovie/interface";

import { HUMAN_F1_PATH_LAW_SKELETON } from "../../internal/native-body/f1-path-law/HUMAN_F1_PATH_LAW_SKELETON";
import { humanF1PathLawCentreLine } from "../../internal/native-body/f1-path-law/humanF1PathLawCentreLine";
import { humanF1PathLawFolds } from "../../internal/native-body/f1-path-law/humanF1PathLawFolds";
import { humanF1PathLawHalfLeast } from "../../internal/native-body/f1-path-law/humanF1PathLawHalfLeast";
import { humanF1PathLawSkeleton } from "../../internal/native-body/f1-path-law/humanF1PathLawSkeleton";

/**
 * The laws of a path (the Human skill's Centres Before Curves, steps 2 and 3): the line a family's sections are centred on, the
 * skeletal datum line tissue is measured from, and the least half length a turn may take.
 *
 * Two centres are kept apart. The loft centre is the path point a section is charted and star-shaped about; it should be the
 * section's own centre, because a section read from an off-centre point is lopsided in phase and loses its star-shape sooner. The
 * scaling centre is where the skeleton crosses the section plane; a tissue ratio applied about it leaves the skeleton where it is. The
 * two differ wherever the bone does not run through the middle of the flesh (the femur lies in front of the thigh's centre behind the
 * knee and behind it at the hip; the spine lies behind the trunk's centre).
 */
export namespace AutoMovieHumanF1PathLaw {
  /**
   * One turn read against the turn rule.
   */
  export interface IFold {
    /** The interior centre's name. */
    centre: string;
    /** The station of the turn's middle, mm. */
    station: number;
    /** The stored half arclength, mm. */
    half: number;
    /** The turn's angle, radians. */
    angle: number;
    /** The section's reach toward the turn's centre of curvature at the turn's middle, mm; null outside the family's knots. */
    concave: number | null;
    /** The least half length the rule allows, mm: `(15 / 16) angle concave`; null without a concave reach. */
    least: number | null;
    /** `half / least`: under 1 the sections cross on the concave side; null without a concave reach. */
    margin: number | null;
  }

  /**
   * The skeletal datum line of a path: joint centres by their names in the placing table, or segment origins by their frames' names.
   * The limbs' are their bones' joint centres. The trunk's rig has no vertebra: its only skeletal datums are the origins of the pelvis
   * (the hip centres' midpoint), the thorax (suprasternale, a point on the front of the manubrium, not on the spine) and the head (the
   * bitragion midpoint), so the trunk's line is a stand-in whose place front to back is uncertain by the sternum-to-vertebral-body depth
   * at the thorax.
   */
  export const SKELETON = HUMAN_F1_PATH_LAW_SKELETON;

  /**
   * The least half length of a turn whose sections stay apart on the concave side, mm.
   *
   * The engine's jointed turn of angle `theta` over the arclength `2 h` turns its tangent by `theta S(x)`, `S(x) = 10 x^3 - 15 x^4 +
   * 6 x^5` of the share `x` of that arclength (`AutoMovieCoreViewAxis.jointed`). The curvature is `theta S'(x) / (2 h)` and `S'` is greatest
   * at the middle, 15/8, so the greatest curvature is `15 theta / (16 h)`. A point at the distance `r` from the path on the side of the
   * centre of curvature moves along the path at the speed `1 - kappa r`; the sections cross where that reaches zero (the regular-offset
   * condition), so they stay apart while `h > (15 / 16) theta r`. The derivation is this package's (`docs/techniques/joint-logic.md`),
   * checked against the engine's path jets by the unit test.
   */
  export function halfLeast(angle: number, reach: number): number {
    return humanF1PathLawHalfLeast(angle, reach);
  }

  /**
   * Every turn of a family against the turn rule: the reach is the family's own section read toward the centre of curvature at the
   * turn's middle, where the curvature is greatest.
   */
  export function folds(family: IAutoMovieHumanConicLoft.IFamily): IFold[] {
    return humanF1PathLawFolds(family);
  }

  /**
   * Where the skeletal datum line (`SKELETON`) crosses each knot's section plane, in the section chart `[u, v]`, mm from the path
   * point; null for a family without a line or a station whose plane the line does not cross.
   */
  export function skeleton(family: IAutoMovieHumanConicLoft.IFamily): ([number, number] | null)[] {
    return humanF1PathLawSkeleton(family);
  }

  /**
   * A family's loft-centre line as its shift from today's path at each knot (`AutoMovieHumanConicRecentre.ILine`).
   *
   * `path` is today's path: every shift is zero, which re-expresses the family as itself. `sections` is the line through the
   * sections' own centres, each the mean of its four guide extremes, smoothed along the path by a Gaussian of the given scale over the
   * knots (each weighted by the stretch of path it stands for), then drawn as the natural cubic through the knots, which is twice
   * differentiable. The default scale is the family's mean guide reach: a centre that wanders within less than the section's own radius
   * is the form of the skin there (a breast, a belly, a calf), which the outlines carry, and a path that followed it would bend the
   * section planes' origins as fast as the wall itself. A family on its median line keeps `v = 0`.
   */
  export function centreLine(family: IAutoMovieHumanConicLoft.IFamily, choice: "path" | "sections", scale?: number): IAutoMovieHumanConicRecentre.ILine {
    return humanF1PathLawCentreLine(family, choice, scale);
  }

  /** One path's skeletal datums in `SKELETON`. */
  export interface ISkeletonEntry {
    /** Joint centres, by their names in the placing table. */
    points?: readonly string[];

    /** Segment origins, by their frames' names. */
    frames?: readonly string[];
  }
}
