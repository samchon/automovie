import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Joints,
} from "@automovie/interface";

import { continueHumanBoneAxis } from "../../internal/kinematics/bone-axis/continueHumanBoneAxis";
import { humanF1JointsArmRoot } from "../../internal/kinematics/f1-joints/humanF1JointsArmRoot";
import { humanF1JointsArmTurn } from "../../internal/kinematics/f1-joints/humanF1JointsArmTurn";
import { humanF1JointsArmpit } from "../../internal/kinematics/f1-joints/humanF1JointsArmpit";
import { humanF1JointsAxilla } from "../../internal/kinematics/f1-joints/humanF1JointsAxilla";
import { humanF1JointsAxisCrown } from "../../internal/kinematics/f1-joints/humanF1JointsAxisCrown";
import { humanF1JointsAxisFloor } from "../../internal/kinematics/f1-joints/humanF1JointsAxisFloor";
import { humanF1JointsBigtoe1 } from "../../internal/kinematics/f1-joints/humanF1JointsBigtoe1";
import { humanF1JointsBigtoe2 } from "../../internal/kinematics/f1-joints/humanF1JointsBigtoe2";
import { humanF1JointsBigtoeEnd } from "../../internal/kinematics/f1-joints/humanF1JointsBigtoeEnd";
import { humanF1JointsBigtoePad } from "../../internal/kinematics/f1-joints/humanF1JointsBigtoePad";
import { humanF1JointsBreastFan } from "../../internal/kinematics/f1-joints/humanF1JointsBreastFan";
import { humanF1JointsBreastRoot } from "../../internal/kinematics/f1-joints/humanF1JointsBreastRoot";
import { humanF1JointsBreastTip } from "../../internal/kinematics/f1-joints/humanF1JointsBreastTip";
import { humanF1JointsCalf } from "../../internal/kinematics/f1-joints/humanF1JointsCalf";
import { humanF1JointsConchaRoot } from "../../internal/kinematics/f1-joints/humanF1JointsConchaRoot";
import { humanF1JointsFoot } from "../../internal/kinematics/f1-joints/humanF1JointsFoot";
import { humanF1JointsFootBall } from "../../internal/kinematics/f1-joints/humanF1JointsFootBall";
import { humanF1JointsFootEnd } from "../../internal/kinematics/f1-joints/humanF1JointsFootEnd";
import { humanF1JointsHand } from "../../internal/kinematics/f1-joints/humanF1JointsHand";
import { humanF1JointsHandEnd } from "../../internal/kinematics/f1-joints/humanF1JointsHandEnd";
import { humanF1JointsIndex1 } from "../../internal/kinematics/f1-joints/humanF1JointsIndex1";
import { humanF1JointsIndex2 } from "../../internal/kinematics/f1-joints/humanF1JointsIndex2";
import { humanF1JointsIndex3 } from "../../internal/kinematics/f1-joints/humanF1JointsIndex3";
import { humanF1JointsIndexEnd } from "../../internal/kinematics/f1-joints/humanF1JointsIndexEnd";
import { humanF1JointsIndexPad } from "../../internal/kinematics/f1-joints/humanF1JointsIndexPad";
import { humanF1JointsIndextoe1 } from "../../internal/kinematics/f1-joints/humanF1JointsIndextoe1";
import { humanF1JointsIndextoe2 } from "../../internal/kinematics/f1-joints/humanF1JointsIndextoe2";
import { humanF1JointsIndextoeEnd } from "../../internal/kinematics/f1-joints/humanF1JointsIndextoeEnd";
import { humanF1JointsIndextoePad } from "../../internal/kinematics/f1-joints/humanF1JointsIndextoePad";
import { humanF1JointsLittletoe1 } from "../../internal/kinematics/f1-joints/humanF1JointsLittletoe1";
import { humanF1JointsLittletoe2 } from "../../internal/kinematics/f1-joints/humanF1JointsLittletoe2";
import { humanF1JointsLittletoeEnd } from "../../internal/kinematics/f1-joints/humanF1JointsLittletoeEnd";
import { humanF1JointsLittletoePad } from "../../internal/kinematics/f1-joints/humanF1JointsLittletoePad";
import { humanF1JointsLowerarm } from "../../internal/kinematics/f1-joints/humanF1JointsLowerarm";
import { humanF1JointsMiddle1 } from "../../internal/kinematics/f1-joints/humanF1JointsMiddle1";
import { humanF1JointsMiddle2 } from "../../internal/kinematics/f1-joints/humanF1JointsMiddle2";
import { humanF1JointsMiddle3 } from "../../internal/kinematics/f1-joints/humanF1JointsMiddle3";
import { humanF1JointsMiddleEnd } from "../../internal/kinematics/f1-joints/humanF1JointsMiddleEnd";
import { humanF1JointsMiddlePad } from "../../internal/kinematics/f1-joints/humanF1JointsMiddlePad";
import { humanF1JointsMiddletoe1 } from "../../internal/kinematics/f1-joints/humanF1JointsMiddletoe1";
import { humanF1JointsMiddletoe2 } from "../../internal/kinematics/f1-joints/humanF1JointsMiddletoe2";
import { humanF1JointsMiddletoeEnd } from "../../internal/kinematics/f1-joints/humanF1JointsMiddletoeEnd";
import { humanF1JointsMiddletoePad } from "../../internal/kinematics/f1-joints/humanF1JointsMiddletoePad";
import { humanF1JointsNoseRoot } from "../../internal/kinematics/f1-joints/humanF1JointsNoseRoot";
import { humanF1JointsNoseTip } from "../../internal/kinematics/f1-joints/humanF1JointsNoseTip";
import { humanF1JointsNostrilRoot } from "../../internal/kinematics/f1-joints/humanF1JointsNostrilRoot";
import { humanF1JointsNostrilTip } from "../../internal/kinematics/f1-joints/humanF1JointsNostrilTip";
import { humanF1JointsPinky1 } from "../../internal/kinematics/f1-joints/humanF1JointsPinky1";
import { humanF1JointsPinky2 } from "../../internal/kinematics/f1-joints/humanF1JointsPinky2";
import { humanF1JointsPinky3 } from "../../internal/kinematics/f1-joints/humanF1JointsPinky3";
import { humanF1JointsPinkyEnd } from "../../internal/kinematics/f1-joints/humanF1JointsPinkyEnd";
import { humanF1JointsPinkyPad } from "../../internal/kinematics/f1-joints/humanF1JointsPinkyPad";
import { humanF1JointsPlate } from "../../internal/kinematics/f1-joints/humanF1JointsPlate";
import { humanF1JointsRing1 } from "../../internal/kinematics/f1-joints/humanF1JointsRing1";
import { humanF1JointsRing2 } from "../../internal/kinematics/f1-joints/humanF1JointsRing2";
import { humanF1JointsRing3 } from "../../internal/kinematics/f1-joints/humanF1JointsRing3";
import { humanF1JointsRingEnd } from "../../internal/kinematics/f1-joints/humanF1JointsRingEnd";
import { humanF1JointsRingPad } from "../../internal/kinematics/f1-joints/humanF1JointsRingPad";
import { humanF1JointsRingtoe1 } from "../../internal/kinematics/f1-joints/humanF1JointsRingtoe1";
import { humanF1JointsRingtoe2 } from "../../internal/kinematics/f1-joints/humanF1JointsRingtoe2";
import { humanF1JointsRingtoeEnd } from "../../internal/kinematics/f1-joints/humanF1JointsRingtoeEnd";
import { humanF1JointsRingtoePad } from "../../internal/kinematics/f1-joints/humanF1JointsRingtoePad";
import { humanF1JointsThigh } from "../../internal/kinematics/f1-joints/humanF1JointsThigh";
import { humanF1JointsThumb1 } from "../../internal/kinematics/f1-joints/humanF1JointsThumb1";
import { humanF1JointsThumb2 } from "../../internal/kinematics/f1-joints/humanF1JointsThumb2";
import { humanF1JointsThumb3 } from "../../internal/kinematics/f1-joints/humanF1JointsThumb3";
import { humanF1JointsThumbEnd } from "../../internal/kinematics/f1-joints/humanF1JointsThumbEnd";
import { humanF1JointsThumbPad } from "../../internal/kinematics/f1-joints/humanF1JointsThumbPad";
import { humanF1JointsToward } from "../../internal/kinematics/f1-joints/humanF1JointsToward";
import { humanF1JointsUpperarm } from "../../internal/kinematics/f1-joints/humanF1JointsUpperarm";
import { humanF1JointsVault } from "../../internal/kinematics/f1-joints/humanF1JointsVault";

/**
 * f1's joint centres on the +Z side in its reference pose: the datums every authored path of the figure runs through.
 *
 * Frame: millimetres, forward +X, up +Y, +Z the stored side. Each value is stored in the frame of the segment it belongs to
 * (`AutoMovieHumanF1Placing.POINTS`) and read here through the chain at the reference pose (`AutoMovieHumanF1Placement.point`), so this
 * module holds no coordinate. The joint centres are the reference rig's bind joint centres, read once offline by the reference
 * conic family's body construction and re-based by its rebase tool. A family names its
 * path by these datums and holds no joint coordinate of its own, so a law that places the joints from a person's measurements
 * replaces the table and every path follows.
 */
export namespace AutoMovieHumanF1Joints {
  /** Reference joint `upperarm_r`. */
  export const upperarm = humanF1JointsUpperarm;

  /** Reference joint `lowerarm_r`. */
  export const lowerarm = humanF1JointsLowerarm;

  /** Reference joint `hand_r`. */
  export const hand = humanF1JointsHand;

  /** Reference joint `thigh_r`. */
  export const thigh = humanF1JointsThigh;

  /** Reference joint `calf_r`. */
  export const calf = humanF1JointsCalf;

  /** Reference joint `foot_r`. */
  export const foot = humanF1JointsFoot;

  /** Reference joint `index_01_r`. */
  export const index1 = humanF1JointsIndex1;

  /** Reference joint `index_02_r`. */
  export const index2 = humanF1JointsIndex2;

  /** Reference joint `index_03_r`. */
  export const index3 = humanF1JointsIndex3;

  /** Reference joint `middle_01_r`. */
  export const middle1 = humanF1JointsMiddle1;

  /** Reference joint `middle_02_r`. */
  export const middle2 = humanF1JointsMiddle2;

  /** Reference joint `middle_03_r`. */
  export const middle3 = humanF1JointsMiddle3;

  /** Reference joint `ring_01_r`. */
  export const ring1 = humanF1JointsRing1;

  /** Reference joint `ring_02_r`. */
  export const ring2 = humanF1JointsRing2;

  /** Reference joint `ring_03_r`. */
  export const ring3 = humanF1JointsRing3;

  /** Reference joint `pinky_01_r`. */
  export const pinky1 = humanF1JointsPinky1;

  /** Reference joint `pinky_02_r`. */
  export const pinky2 = humanF1JointsPinky2;

  /** Reference joint `pinky_03_r`. */
  export const pinky3 = humanF1JointsPinky3;

  /** Reference joint `thumb_01_r`. */
  export const thumb1 = humanF1JointsThumb1;

  /** Reference joint `thumb_02_r`. */
  export const thumb2 = humanF1JointsThumb2;

  /** Reference joint `thumb_03_r`. */
  export const thumb3 = humanF1JointsThumb3;

  /** Reference joint `bigtoe_01_r`. */
  export const bigtoe1 = humanF1JointsBigtoe1;

  /** Reference joint `bigtoe_02_r`. */
  export const bigtoe2 = humanF1JointsBigtoe2;

  /** Reference joint `indextoe_01_r`. */
  export const indextoe1 = humanF1JointsIndextoe1;

  /** Reference joint `indextoe_02_r`. */
  export const indextoe2 = humanF1JointsIndextoe2;

  /** Reference joint `middletoe_01_r`. */
  export const middletoe1 = humanF1JointsMiddletoe1;

  /** Reference joint `middletoe_02_r`. */
  export const middletoe2 = humanF1JointsMiddletoe2;

  /** Reference joint `ringtoe_01_r`. */
  export const ringtoe1 = humanF1JointsRingtoe1;

  /** Reference joint `ringtoe_02_r`. */
  export const ringtoe2 = humanF1JointsRingtoe2;

  /** Reference joint `littletoe_01_r`. */
  export const littletoe1 = humanF1JointsLittletoe1;

  /** Reference joint `littletoe_02_r`. */
  export const littletoe2 = humanF1JointsLittletoe2;

  /** The far point of the index finger's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
  export const indexPad = humanF1JointsIndexPad;

  /** The far point of the middle finger's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
  export const middlePad = humanF1JointsMiddlePad;

  /** The far point of the ring finger's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
  export const ringPad = humanF1JointsRingPad;

  /** The far point of the pinky finger's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
  export const pinkyPad = humanF1JointsPinkyPad;

  /** The far point of the thumb's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
  export const thumbPad = humanF1JointsThumbPad;

  /** The far point of the big toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
  export const bigtoePad = humanF1JointsBigtoePad;

  /** The far point of the index toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
  export const indextoePad = humanF1JointsIndextoePad;

  /** The far point of the middle toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
  export const middletoePad = humanF1JointsMiddletoePad;

  /** The far point of the ring toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
  export const ringtoePad = humanF1JointsRingtoePad;

  /** The far point of the little toe's pad: the skin's farthest point along its last segment, within 6 mm of that segment's line. Its path aims at it. */
  export const littletoePad = humanF1JointsLittletoePad;

  /** Foot of the vertical axis the trunk is read about, below the crotch on the median line. */
  export const axisFloor = humanF1JointsAxisFloor;

  /** Top of the trunk's axis, above the crown. */
  export const axisCrown = humanF1JointsAxisCrown;

  /** Where the leg's path ends past the ankle, in the ball of the foot. */
  export const footBall = humanF1JointsFootBall;

  /**
   * The armpit's crease, where the arm's inner side meets the trunk's side. The armscye is the sagittal plane at its side distance: the trunk
   * owns the skin medial of that plane, the arm the rest.
   */
  export const armpit = humanF1JointsArmpit;

  /**
   * Where the arm's path starts, inside the trunk beside the armscye's plane, 35 mm above the armpit's crease and midway between the
   * shoulder's fore and aft edges. The path leaves it straight to the side, so the arm's first sections lie beside that plane.
   */
  export const armRoot = humanF1JointsArmRoot;

  /** The corner the arm's path turns at, round the shoulder, from straight to the side to the line down to the elbow. */
  export const armTurn = humanF1JointsArmTurn;

  /**
   * The auricle's long axis, from below the lobule to under the helix's top, through the middle of its cranial sheet. The ear frame's Y runs
   * from its first centre to its last (`AutoMovieHumanF1Frames`).
   */
  export const plate = humanF1JointsPlate;

  /** Where the nose's path starts, inside the face 5 mm behind the frontal plane through the alar grooves. */
  export const noseRoot = humanF1JointsNoseRoot;

  /** Where the nose's path ends, straight forward past its tip. */
  export const noseTip = humanF1JointsNoseTip;

  /** The middle of the concha's floor, 6 mm under its skin: the level tragion is read at. */
  export const conchaRoot = humanF1JointsConchaRoot;

  /**
   * Where the breast's path starts, inside the chest 30 mm behind the dome's top along the skin's normal there: the top is the skin's
   * point farthest along that normal, and the normal the vector area of the skin within 12 mm of the top.
   */
  export const breastRoot = humanF1JointsBreastRoot;

  /** Where the breast's path ends, along the same normal 8 mm past the top. */
  export const breastTip = humanF1JointsBreastTip;

  /** Where a nostril's path starts, below the nose under the middle of the nostril's mouth. */
  export const nostrilRoot = humanF1JointsNostrilRoot;

  /** Where a nostril's path ends, straight up inside the nose. */
  export const nostrilTip = humanF1JointsNostrilTip;

  /**
   * Where the arm's and the hand's paths end: 40 mm past the middle finger's first joint along the mean direction of the four fingers'
   * first segments (`toward(middle1, [[index1, index2], [middle1, middle2], [ring1, ring2], [pinky1, pinky2]], 40)` at the reference
   * pose), a point of the hand, about which the palm's sections past the knuckles are read.
   */
  export const handEnd = humanF1JointsHandEnd;

  /**
   * Where the leg's path ends: 40 mm past the ball of the foot along the mean direction of the five toes' first segments
   * (`toward(footBall, [[bigtoe1, bigtoe2], ..., [littletoe1, littletoe2]], 40)` at the reference pose), a point of the foot.
   */
  export const footEnd = humanF1JointsFootEnd;

  /** Where the index finger's path ends: 4 mm past its pad's far point on the line from its last joint (`beyond(index3, indexPad, 4)`), a point of its distal phalanx. */
  export const indexEnd = humanF1JointsIndexEnd;

  /** Where the middle finger's path ends: `beyond(middle3, middlePad, 4)`, a point of its distal phalanx. */
  export const middleEnd = humanF1JointsMiddleEnd;

  /** Where the ring finger's path ends: `beyond(ring3, ringPad, 4)`, a point of its distal phalanx. */
  export const ringEnd = humanF1JointsRingEnd;

  /** Where the pinky finger's path ends: `beyond(pinky3, pinkyPad, 4)`, a point of its distal phalanx. */
  export const pinkyEnd = humanF1JointsPinkyEnd;

  /** Where the thumb's path ends: `beyond(thumb3, thumbPad, 4)`, a point of its distal phalanx. */
  export const thumbEnd = humanF1JointsThumbEnd;

  /** Where the big toe's path ends: `beyond(bigtoe2, bigtoePad, 4)`, a point of its distal segment. */
  export const bigtoeEnd = humanF1JointsBigtoeEnd;

  /** Where the index toe's path ends: `beyond(indextoe2, indextoePad, 4)`, a point of its distal segment. */
  export const indextoeEnd = humanF1JointsIndextoeEnd;

  /** Where the middle toe's path ends: `beyond(middletoe2, middletoePad, 4)`, a point of its distal segment. */
  export const middletoeEnd = humanF1JointsMiddletoeEnd;

  /** Where the ring toe's path ends: `beyond(ringtoe2, ringtoePad, 4)`, a point of its distal segment. */
  export const ringtoeEnd = humanF1JointsRingtoeEnd;

  /** Where the little toe's path ends: `beyond(littletoe2, littletoePad, 4)`, a point of its distal segment. */
  export const littletoeEnd = humanF1JointsLittletoeEnd;

  /**
   * The path of the reference's armpit slit, through the slit's air from under the crease's front to the cusp behind it, as the
   * reference conic family's body construction laid it; points of the thorax, on whose side the slit was read. The figure cuts no
   * slit; the armscye's observers read the reference's slit along it.
   */
  export const axilla = humanF1JointsAxilla;

  /**
   * The path of the vault cutter, a constructed form outside the body.
   *
   * Laid as the reference conic family's body construction laid it, in points of the thorax.
   */
  export const vault = humanF1JointsVault;

  /**
   * Where the breast's band fans against the trunk below the breast's side (`AutoMovieHumanF1.BREAST_FAN_FILL_MM` fairs the skin about
   * it): a dark dash on `fold.left` (px 600..640 x 335..345), folds of 14 degrees in the band's own triangles at
   * [98..101, 1243..1247, 109..111] in the reference pose, where the port loop's distance falls from 56 to 47 mm within an eighth of a
   * turn. A point of the thorax.
   */
  export const breastFan = humanF1JointsBreastFan;

  /** The point `length` millimetres past `b` on the line from `a` through `b`: where a digit's path ends beyond its last joint. */
  export function beyond(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    length: number,
  ): AutoMovieVector3Tuple {
    return continueHumanBoneAxis(a, b, length);
  }

  /** The point `length` millimetres past `from` along the mean of the unit directions of `segments`: where a limb's path runs on past its knuckles toward its digits. */
  export function toward(
    from: AutoMovieVector3Tuple,
    segments: IAutoMovieHumanF1Joints.TowardSegments,
    length: number,
  ): AutoMovieVector3Tuple {
    return humanF1JointsToward(from, segments, length);
  }
}
