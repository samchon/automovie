import type {
  IAutoMovieHumanF1Frames,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_FRAMES_ANGLES } from "../../internal/kinematics/f1-frames/HUMAN_F1_FRAMES_ANGLES";
import { HUMAN_F1_FRAMES_AURICLE } from "../../internal/kinematics/f1-frames/HUMAN_F1_FRAMES_AURICLE";
import { HUMAN_F1_FRAMES_BREAST_DEPTH } from "../../internal/kinematics/f1-frames/HUMAN_F1_FRAMES_BREAST_DEPTH";
import { humanF1FramesJoints } from "../../internal/kinematics/f1-frames/humanF1FramesJoints";
import { humanF1FramesSegments } from "../../internal/kinematics/f1-frames/humanF1FramesSegments";
import { humanF1FramesWorld } from "../../internal/kinematics/f1-frames/humanF1FramesWorld";

/**
 * f1's segment-frame tree in its reference pose: every segment's parent, its frame built from f1's own joint centres and landmarks
 * (`AutoMovieHumanF1Joints`, `AutoMovieHumanF1Landmarks`) by the rule written beside it, and the chain of reference rotations that
 * returns it.
 *
 * The chain is stored (`AutoMovieHumanF1Placing.CHAIN`, written from these rules by the reference conic family's rebase tool) and is
 * the one definition every part is placed by: `joints` and `world` read it. The rules here are its written
 * definition: `segments` applies them to the landmarks, which at the reference pose are themselves read through the stored chain, and a
 * unit test holds that the rules return that chain within rounding, so a rule and the stored chain cannot part unnoticed.
 *
 * The tree: pelvis (root) > thorax > head > ear, nose, eye and mouth; thorax > breast; thorax > humerus > forearm > hand > each finger's proximal,
 * middle and distal phalanges, and hand > the thumb's metacarpal, proximal and distal phalanges; pelvis > femur > tibia > foot > each
 * toe's phalanges. Pelvis, thorax and head are distinct frames although one trunk family carries all three, so the ear, the nose and the
 * breast have their anatomical parents; they are rigid to each other for now.
 *
 * Handedness: every frame is right-handed with X forward, Y by ISB and Z = X x Y, which points along +Z for the stored side, the side
 * whose datums the joint table holds. Under ISB's convention that side plays the right limb (the reference rig's `_r` joints), while the
 * repository's views label it left; the figure is mirror-symmetric, so this is a naming difference, not geometry. The twin is the
 * reflection in z = 0, `AutoMovieHumanSegmentFrame.mirror`, whose joint rotations are `D R D` with `D = diag(1, 1, -1)`.
 *
 * Origins: every articulated segment's origin is its proximal joint centre, the joint the chain pivots it about. Where ISB puts its own
 * origin elsewhere (the forearm at US, the tibia at IM, a phalanx midway between its base and head), that is a constant translation inside
 * the segment that changes no axis and no joint angle. Rigid parts keep the origins named in their rules.
 *
 * Joints and rigid parts: the articulated joints are the shoulder, the elbow, the wrist, the fingers' and the thumb's, the hip, the knee,
 * the ankle and the toes' (`AutoMovieHumanF1Placement.ARTICULATED`), and the neutral pose sets those to the identity, save the thumb's
 * carpometacarpal, whose frame stands on the hand rather than on the trapezium: it keeps its reference mount, as the shoulder does, and the
 * bind turns both (`AutoMovieHumanF1Placement.BOUND`). The ear, the nose
 * and the breast are rigid parts (`AutoMovieHumanF1Placement.RIGID`): their rotation says how the part stands on its parent and is a
 * constant of the body, so the neutral pose keeps it.
 *
 * Two readings of the reference pose that look unanatomical are the definitions' own, and no frame is tuned to mend them:
 * - The elbow reads 27.0 degrees of flexion, while the lines through the joint centres (GH to the elbow centre, the elbow centre to the
 *   wrist centre) stand 36.6 degrees apart. ISB's long axes are not those lines: the humerus's runs from the epicondyles' midpoint to
 *   GH and the forearm's from the ulnar styloid to that midpoint, and US stands on the wrist's ulnar side, off the wrist centre, so the
 *   two ISB axes stand 27.4 degrees apart (read by the reference conic family's frame study).
 * - The wrist reads -19.8 degrees of axial rotation. The forearm's Z comes from the plane of the two styloids and the epicondyles'
 *   midpoint, the hand's from the line across the knuckles (the fifth metacarpal head to the second), a declared substitute for the
 *   third metacarpal's unpalpable sagittal plane; the two substitutes are different lines of the wrist and the hand, and their angle
 *   about the long axis is the reading.
 */
export namespace AutoMovieHumanF1Frames {
  /**
   * The joints ISB writes angles for, with their sequences, each angle named for its positive sense.
   *
   * Read in the published text (2026-11-14): the shoulder, Wu et al. 2005 2.4.7, "plane of elevation, 0 degrees is abduction, 90 degrees
   * is forward flexion", "elevation (negative)" and axial rotation "endo- or internal-rotation (positive)"; the elbow, 3.4.1, "flexion
   * (positive) and hyperextension (negative)", the carrying angle, "pronation (positive) and supination (negative)"; the ankle, Wu et
   * al. 2002 3.5, "dorsiflexion (positive)", "inversion (positive)", "internal rotation (positive)". For the hip, Wu et al. 2002 4.5
   * names "flexion or extension", "adduction or abduction" and "internal or external rotation" without a sign, and the paper has no knee
   * section (ankle, hip and spine only): the hip's and the knee's names are the sense of a positive rotation about the axes ISB defines
   * (about the parent's Z to the right, a positive turn carries the femur's distal end forward, flexion, and the tibia's forward too,
   * extension), since Grood and Suntay 1983, whom the knee follows, could not be reached. The wrist's section was not read.
   */
  export const ANGLES = HUMAN_F1_FRAMES_ANGLES;

  /**
   * The auricle's plane normal, from the least-squares plane `z = 26.36 - 0.651 x + 0.041 y` of the auricle read by
   * the reference conic family's helix ridge scan (recorded on `AutoMovieHumanF1Joints.antihelix`): `(0.651, -0.041, 1)`, pointing
   * out (+Z).
   */
  export const AURICLE = HUMAN_F1_FRAMES_AURICLE;

  /** How far the breast's path root stands inside the chest behind the dome's top along its normal, mm (`AutoMovieHumanF1Joints.breastRoot`). */
  export const BREAST_DEPTH = HUMAN_F1_FRAMES_BREAST_DEPTH;

  /**
   * Every segment parent-first, in the reference pose, by its rule.
   *
   * @param J The joint table the rules read; absent, f1's own at the reference pose.
   * @param L The landmark table the rules read; absent, f1's own at the reference pose.
   */
  export function segments(
    J: IAutoMovieHumanF1Frames.IJointLandmarks | undefined = undefined,
    L?: IAutoMovieHumanF1Frames.ILandmarks,
  ): IAutoMovieHumanF1Frames.ISegment[] {
    return humanF1FramesSegments(J, L);
  }

  /** The chain of reference rotations, parent-first: the stored chain, which the rules of `segments` return within rounding. */
  export function joints(): IAutoMovieHumanSegmentJoint[] {
    return humanF1FramesJoints();
  }

  /** The frames for a pose given as one rotation per joint by segment name; a joint the pose leaves undefined keeps its reference rotation. */
  export function world(
    pose: IAutoMovieHumanF1Placement.IPose,
  ): Map<string, IAutoMovieHumanSegmentFrame> {
    return humanF1FramesWorld(pose);
  }
}
