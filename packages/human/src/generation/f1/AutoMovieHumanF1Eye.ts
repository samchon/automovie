import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { AutoMovieHumanConicSection } from "../AutoMovieHumanConicSection";
import { AutoMovieHumanF1Joints } from "../AutoMovieHumanF1Joints";
import { AutoMovieHumanF1Placement } from "../AutoMovieHumanF1Placement";

/**
 * f1's eye on the +Z side: the opening between the lids and the globe in it.
 * The other side is its mirror image.
 *
 * The lids are the head's own skin, which runs on over the opening. The
 * fissure is cut out of it, a lens of conics square to the eye's axis whose
 * wall is the lids' thickness, and closes in a bowl round the globe; the globe
 * is a sphere merged into that bowl. MakeHuman's head does the same with its
 * lid margin's ring, the wall it carries in to the conjunctiva, and the eyeball
 * inside.
 *
 * Both courses run along the eye's axis; charts are `u` up and `v` lateral.
 */
export namespace AutoMovieHumanF1Eye {
  /** The globe's radius, mm: the reference's lids' inner margins stand 14.5 to 15.1 mm from its centre. */
  const RADIUS: number = 14.4;

  /** How far behind the globe's centre its course starts, mm. */
  const BACK: number = 3;

  /** Half the globe's breadth where its course starts. */
  const WAIST: number = Math.sqrt(RADIUS ** 2 - BACK ** 2);

  /** The shoulder of a quarter ellipse. */
  const ELLIPSE: number = Math.SQRT2 - 1;

  /**
   * The fissure's cutter, 5 mm in front of the globe's centre at station 0.
   * Its extremes are the reference's lid margin, read in the eye's frame: the
   * outer edge at the stations it stands at (the upper lid's 11.5 mm, the
   * lower's 8, the canthi's 1 to 2) and the inner edge, which the wall narrows
   * to. The shoulders are an ESTIMATE, set on close views beside the
   * reference. One person's reading: provisional until other people's are read
   * (#3175).
   */
  export const FISSURE: IAutoMovieHumanConicLoft.IFamily = {
    name: "fissure",
    centres: [
      AutoMovieHumanF1Joints.fissureRoot,
      AutoMovieHumanF1Joints.fissureTip,
    ],
    halves: [],
    up: AutoMovieHumanF1Placement.direction("fissure.up"),
    layout: AutoMovieHumanConicSection.limb(0),
    knots: [0, 8, 16],
    values: [
      // the upper lid's apex: up, lateral
      [5.9, 6.8, 7.7],
      [-2.8, -2.8, -2.8],
      // the outer canthus
      [-1, -1, -1],
      [16.4, 17, 17.6],
      // the lower lid's apex
      [-4.4, -6, -7.6],
      [2.7, 2.7, 2.7],
      // the inner canthus
      [-0.5, -0.5, -0.5],
      [-16.6, -17.2, -17.8],
      // shoulders: upper outer, lower outer, lower inner, upper inner
      [0.4, 0.4, 0.4],
      [0.42, 0.42, 0.42],
      [0.33, 0.33, 0.33],
      [0.36, 0.36, 0.36],
    ],
    tips: [{ from: 3, tip: -5, covered: true, rings: 30 }, null],
  };

  /** The globe: a sphere closed at both poles. */
  export const GLOBE: IAutoMovieHumanConicLoft.IFamily = {
    name: "globe",
    centres: [
      AutoMovieHumanF1Joints.globeRoot,
      AutoMovieHumanF1Joints.globeTip,
    ],
    halves: [],
    up: AutoMovieHumanF1Placement.direction("globe.up"),
    layout: AutoMovieHumanConicSection.limb(0),
    knots: [0, BACK],
    values: [
      [WAIST, RADIUS],
      [0, 0],
      [0, 0],
      [WAIST, RADIUS],
      [-WAIST, -RADIUS],
      [0, 0],
      [0, 0],
      [-WAIST, -RADIUS],
      [ELLIPSE, ELLIPSE],
      [ELLIPSE, ELLIPSE],
      [ELLIPSE, ELLIPSE],
      [ELLIPSE, ELLIPSE],
    ],
    tips: [
      { from: 0, tip: BACK - RADIUS, covered: true, rings: 20 },
      { from: BACK, tip: BACK + RADIUS, rings: 40 },
    ],
  };
}
