import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Joints,
} from "@automovie/interface";

import { AutoMovieHumanF1Placement } from "./AutoMovieHumanF1Placement";

/**
 * f1's joint centres on the +Z side in its reference pose: the datums every authored course of the figure runs through.
 *
 * Frame: millimetres, forward +X, up +Y, +Z the stored side. Each value is stored in the frame of the segment it belongs to
 * (`AutoMovieHumanF1Placing.POINTS`) and read here through the chain at the reference pose (`AutoMovieHumanF1Placement.point`), so this
 * module holds no coordinate. The joint centres are the reference rig's bind joint centres, read once offline by
 * `test/src/reference-conics/FamilyConicBody.ts --emit-joints` and re-based by `FamilyConicRebase.ts --tables`. A family names its
 * course by these datums and holds no joint coordinate of its own, so a law that places the joints from a person's measurements
 * replaces the table and every course follows.
 */
export namespace AutoMovieHumanF1Joints {
  /** Reference joint `upperarm_r`. */
  export const upperarm: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("upperarm");

  /** Reference joint `lowerarm_r`. */
  export const lowerarm: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("lowerarm");

  /** Reference joint `hand_r`. */
  export const hand: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("hand");

  /** Reference joint `thigh_r`. */
  export const thigh: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("thigh");

  /** Reference joint `calf_r`. */
  export const calf: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("calf");

  /** Reference joint `foot_r`. */
  export const foot: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("foot");

  /** Reference joint `index_01_r`. */
  export const index1: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("index1");

  /** Reference joint `index_02_r`. */
  export const index2: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("index2");

  /** Reference joint `index_03_r`. */
  export const index3: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("index3");

  /** Reference joint `middle_01_r`. */
  export const middle1: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("middle1");

  /** Reference joint `middle_02_r`. */
  export const middle2: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("middle2");

  /** Reference joint `middle_03_r`. */
  export const middle3: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("middle3");

  /** Reference joint `ring_01_r`. */
  export const ring1: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("ring1");

  /** Reference joint `ring_02_r`. */
  export const ring2: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("ring2");

  /** Reference joint `ring_03_r`. */
  export const ring3: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("ring3");

  /** Reference joint `pinky_01_r`. */
  export const pinky1: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("pinky1");

  /** Reference joint `pinky_02_r`. */
  export const pinky2: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("pinky2");

  /** Reference joint `pinky_03_r`. */
  export const pinky3: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("pinky3");

  /** Reference joint `thumb_01_r`. */
  export const thumb1: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("thumb1");

  /** Reference joint `thumb_02_r`. */
  export const thumb2: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("thumb2");

  /** Reference joint `thumb_03_r`. */
  export const thumb3: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("thumb3");

  /** Reference joint `bigtoe_01_r`. */
  export const bigtoe1: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("bigtoe1");

  /** Reference joint `bigtoe_02_r`. */
  export const bigtoe2: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("bigtoe2");

  /** Reference joint `indextoe_01_r`. */
  export const indextoe1: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("indextoe1");

  /** Reference joint `indextoe_02_r`. */
  export const indextoe2: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("indextoe2");

  /** Reference joint `middletoe_01_r`. */
  export const middletoe1: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("middletoe1");

  /** Reference joint `middletoe_02_r`. */
  export const middletoe2: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("middletoe2");

  /** Reference joint `ringtoe_01_r`. */
  export const ringtoe1: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("ringtoe1");

  /** Reference joint `ringtoe_02_r`. */
  export const ringtoe2: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("ringtoe2");

  /** Reference joint `littletoe_01_r`. */
  export const littletoe1: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("littletoe1");

  /** Reference joint `littletoe_02_r`. */
  export const littletoe2: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("littletoe2");

  /** The far point of the index finger's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its course aims at it. */
  export const indexPad: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("indexPad");

  /** The far point of the middle finger's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its course aims at it. */
  export const middlePad: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("middlePad");

  /** The far point of the ring finger's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its course aims at it. */
  export const ringPad: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("ringPad");

  /** The far point of the pinky finger's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its course aims at it. */
  export const pinkyPad: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("pinkyPad");

  /** The far point of the thumb's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its course aims at it. */
  export const thumbPad: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("thumbPad");

  /** The far point of the big toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its course aims at it. */
  export const bigtoePad: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("bigtoePad");

  /** The far point of the index toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its course aims at it. */
  export const indextoePad: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("indextoePad");

  /** The far point of the middle toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its course aims at it. */
  export const middletoePad: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("middletoePad");

  /** The far point of the ring toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its course aims at it. */
  export const ringtoePad: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("ringtoePad");

  /** The far point of the little toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its course aims at it. */
  export const littletoePad: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("littletoePad");

  /** Foot of the vertical axis the trunk is read about, below the crotch on the median line. */
  export const axisFloor: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("axisFloor");

  /** Top of the trunk's axis, above the crown. */
  export const axisCrown: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("axisCrown");

  /** Where the leg's course ends past the ankle, in the ball of the foot. */
  export const footBall: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("footBall");

  /**
   * The armpit's crease, where the arm's inner side meets the trunk's side. The armscye is the sagittal plane at its side distance: the trunk
   * owns the skin medial of that plane, the arm the rest.
   */
  export const armpit: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("armpit");

  /**
   * Where the arm's course starts, inside the trunk beside the armscye's plane, 35 mm above the armpit's crease and midway between the
   * shoulder's fore and aft edges. The course leaves it straight to the side, so the arm's first sections lie beside that plane.
   */
  export const armRoot: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("armRoot");

  /** The corner the arm's course turns at, round the shoulder, from straight to the side to the line down to the elbow. */
  export const armTurn: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("armTurn");

  /**
   * The auricle's long axis, from below the lobule to under the helix's top, through the middle of its cranial sheet. The ear frame's Y runs
   * from its first centre to its last (`AutoMovieHumanF1Frames`).
   */
  export const plate: AutoMovieVector3Tuple[] =
    AutoMovieHumanF1Placement.points("plate");

  /** Where the nose's course starts, inside the face 5 mm behind the frontal plane through the alar grooves. */
  export const noseRoot: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("noseRoot");

  /** Where the nose's course ends, straight forward past its tip. */
  export const noseTip: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("noseTip");

  /** The middle of the concha's floor, 6 mm under its skin: the level tragion is read at. */
  export const conchaRoot: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("conchaRoot");

  /**
   * Where the breast's course starts, inside the chest 30 mm behind the dome's top along the skin's normal there: the top is the skin's
   * point farthest along that normal, and the normal the vector area of the skin within 12 mm of the top.
   */
  export const breastRoot: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("breastRoot");

  /** Where the breast's course ends, along the same normal 8 mm past the top. */
  export const breastTip: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("breastTip");

  /** Where the palpebral fissure's course starts, inside the globe, under the middle of the opening. */
  export const fissureRoot: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("fissureRoot");

  /** Where the fissure's course ends, forward along the eye's axis in front of the lids. */
  export const fissureTip: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("fissureTip");

  /** Where the globe's course starts, 3 mm behind its centre. */
  export const globeRoot: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("globeRoot");

  /** Where the globe's course ends, at its front pole. */
  export const globeTip: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("globeTip");

  /** Where a nostril's course starts, below the nose under the middle of the nostril's mouth. */
  export const nostrilRoot: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("nostrilRoot");

  /** Where a nostril's course ends, straight up inside the nose. */
  export const nostrilTip: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("nostrilTip");

  /**
   * Where the arm's and the hand's courses end: 40 mm past the middle finger's first joint along the mean direction of the four fingers'
   * first segments (`toward(middle1, [[index1, index2], [middle1, middle2], [ring1, ring2], [pinky1, pinky2]], 40)` at the reference
   * pose), a point of the hand, about which the palm's sections past the knuckles are read.
   */
  export const handEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("handEnd");

  /**
   * Where the leg's course ends: 40 mm past the ball of the foot along the mean direction of the five toes' first segments
   * (`toward(footBall, [[bigtoe1, bigtoe2], ..., [littletoe1, littletoe2]], 40)` at the reference pose), a point of the foot.
   */
  export const footEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("footEnd");

  /** Where the index finger's course ends: 4 mm past its pad's far point on the line from its last joint (`beyond(index3, indexPad, 4)`), a point of its distal phalanx. */
  export const indexEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("indexEnd");

  /** Where the middle finger's course ends: `beyond(middle3, middlePad, 4)`, a point of its distal phalanx. */
  export const middleEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("middleEnd");

  /** Where the ring finger's course ends: `beyond(ring3, ringPad, 4)`, a point of its distal phalanx. */
  export const ringEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("ringEnd");

  /** Where the pinky finger's course ends: `beyond(pinky3, pinkyPad, 4)`, a point of its distal phalanx. */
  export const pinkyEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("pinkyEnd");

  /** Where the thumb's course ends: `beyond(thumb3, thumbPad, 4)`, a point of its distal phalanx. */
  export const thumbEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("thumbEnd");

  /** Where the big toe's course ends: `beyond(bigtoe2, bigtoePad, 4)`, a point of its distal segment. */
  export const bigtoeEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("bigtoeEnd");

  /** Where the index toe's course ends: `beyond(indextoe2, indextoePad, 4)`, a point of its distal segment. */
  export const indextoeEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("indextoeEnd");

  /** Where the middle toe's course ends: `beyond(middletoe2, middletoePad, 4)`, a point of its distal segment. */
  export const middletoeEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("middletoeEnd");

  /** Where the ring toe's course ends: `beyond(ringtoe2, ringtoePad, 4)`, a point of its distal segment. */
  export const ringtoeEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("ringtoeEnd");

  /** Where the little toe's course ends: `beyond(littletoe2, littletoePad, 4)`, a point of its distal segment. */
  export const littletoeEnd: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("littletoeEnd");

  /**
   * The course of the reference's armpit slit, through the slit's air from under the crease's front to the cusp behind it, as
   * `test/src/reference-conics/FamilyConicBody.ts` laid it (`AXILLA`); points of the thorax, on whose side the slit was read. The figure
   * cuts no slit; the armscye's observers read the reference's slit along it (`FamilyConicAxillaSlit`).
   */
  export const axilla: AutoMovieVector3Tuple[] =
    AutoMovieHumanF1Placement.points("axilla");

  /** The course of the vault cutter (`AutoMovieHumanF1Vault`, a constructed form outside the body), as `FamilyConicBody.ts` laid it (`VAULT`); points of the thorax. */
  export const vault: AutoMovieVector3Tuple[] =
    AutoMovieHumanF1Placement.points("vault");

  /**
   * Where the breast's band fans against the trunk below the breast's side (`AutoMovieHumanF1.BREAST_FAN_FILL_MM` fairs the skin about
   * it): a dark dash on `fold.left` (px 600..640 x 335..345), folds of 14 degrees in the band's own triangles at
   * [98..101, 1243..1247, 109..111] in the reference pose, where the port loop's distance falls from 56 to 47 mm within an eighth of a
   * turn. A point of the thorax.
   */
  export const breastFan: AutoMovieVector3Tuple =
    AutoMovieHumanF1Placement.point("breastFan");

  /** The point `length` millimetres past `b` on the line from `a` through `b`: where a digit's course ends beyond its last joint. */
  export function beyond(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    length: number,
  ): AutoMovieVector3Tuple {
    const d: number = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    return [
      b[0] + ((b[0] - a[0]) * length) / d,
      b[1] + ((b[1] - a[1]) * length) / d,
      b[2] + ((b[2] - a[2]) * length) / d,
    ];
  }

  /** The point `length` millimetres past `from` along the mean of the unit directions of `segments`: where a limb's course runs on past its knuckles toward its digits. */
  export function toward(
    from: AutoMovieVector3Tuple,
    segments: IAutoMovieHumanF1Joints.TowardSegments,
    length: number,
  ): AutoMovieVector3Tuple {
    const sum: number[] = [0, 0, 0];
    for (const [a, b] of segments) {
      const d: number = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      for (let c: number = 0; c < 3; ++c)
        sum[c] = sum[c]! + (b[c]! - a[c]!) / d;
    }
    const l: number = Math.hypot(sum[0]!, sum[1]!, sum[2]!);
    return [
      from[0] + (sum[0]! * length) / l,
      from[1] + (sum[1]! * length) / l,
      from[2] + (sum[2]! * length) / l,
    ];
  }
}
