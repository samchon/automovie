import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanChainRings,
  IAutoMovieHumanJointCentres,
  IAutoMovieHumanNeutral,
} from "@automovie/interface";

import { HUMAN_NEUTRAL_LEVEL } from "../../internal/rest-pose/neutral/HUMAN_NEUTRAL_LEVEL";
import { HUMAN_NEUTRAL_READS } from "../../internal/rest-pose/neutral/HUMAN_NEUTRAL_READS";
import { HUMAN_NEUTRAL_WRIST_TWIST } from "../../internal/rest-pose/neutral/HUMAN_NEUTRAL_WRIST_TWIST";
import { humanNeutralDerive } from "../../internal/rest-pose/neutral/humanNeutralDerive";
import { humanNeutralFrames } from "../../internal/rest-pose/neutral/humanNeutralFrames";
import { humanNeutralOf } from "../../internal/rest-pose/neutral/humanNeutralOf";

/**
 * The anatomical neutral of a generated body, derived from its bind skeleton.
 *
 * Generation achieves a posture: an A-pose with relaxed hands. That posture is
 * an observation and the skin's bind, not a clinical zero. Neutral is the
 * standing body the clinical angles are measured from (the Neutral-0 position
 * of DGUV F 4030: upright, arms hanging, thumbs forward, feet parallel), reached
 * from the bind by one rotation per bone, and those rotations are the body's
 * achieved offset. A bone that no piece names rides its parent, so its offset
 * is zero. Each joint's rule is its own piece, composed here parent before
 * child; a hinge whose neutral is straight on its parent (Neutral-0: extension
 * is the zero of flexion) is `AutoMovieHumanNeutralTurn.straighten` of its bone
 * along the limb's line:
 *
 * - Arm: {@link AutoMovieHumanNeutralShoulder} (resting at the side),
 *   the elbow straight (the forearm on the arm's line),
 *   {@link AutoMovieHumanNeutralForearm} (thumbs forward) and the wrist straight
 *   (the hand on the forearm's line, before the forearm's twist).
 * - Thumb: {@link AutoMovieHumanNeutralThumbCmc} (toward the index
 *   metacarpal, clear of the hand), and its two hinges straight on
 *   the line it lies along.
 * - Fingers: {@link AutoMovieHumanNeutralKnuckle},
 *   its two interphalangeal hinges straight, the finger straight on the hand, parted by the
 *   least spread at which neighbours do not cross.
 * - Leg: {@link AutoMovieHumanNeutralHip} (the least abduction at which the
 *   thighs do not cross), the knee straight (the shank plumb under
 *   the knee) and
 *   {@link AutoMovieHumanNeutralAnkle} (the sole level, the foot straight ahead).
 * - Spine, neck, head, jaw, eyes, girdle: as they stand. A standing column is
 *   its own neutral, and the head is built in the Frankfort plane, so no
 *   reference says otherwise.
 *
 * The rig's rest stays the bind, since a skin has one rest frame: neutral is a
 * pose of the rig, and every clinical pose is a further pose of neutral.
 */
export namespace AutoMovieHumanNeutral {
  /** The chains of skin the neutral reads, so a caller samples no more. */
  export const READS = HUMAN_NEUTRAL_READS;

  /**
   * The chains of {@link READS} whose stations are heights (the level trunk):
   * the body lane's limbs and digits carry stations along their own axes, so
   * the neutral's reads at heights take only these, and the limb and digit
   * clearances fall back to their bind directions as for an absent chain.
   */
  export const LEVEL = HUMAN_NEUTRAL_LEVEL;

  /** Share of the forearm's twist the wrist carries. */
  export const WRIST_TWIST = HUMAN_NEUTRAL_WRIST_TWIST;

  /**
   * Every bone's segment frame at neutral: the joint centres and clinical axes
   * the pose fields turn about, which a limb lofted in its own frame reads.
   *
   * The frames are a function of the generated skeleton alone, derived from
   * the same centres the rig binds to, so a body that changes its skeleton
   * changes its frames and nothing else is stored.
   *
   * @param joints The skeleton at neutral, from {@link derive}.
   * @returns One frame per bone, parent before child.
   */
  export function frames(
    joints: readonly IAutoMovieHumanJointCentres.IJoint[],
  ): IAutoMovieHumanNeutral.IFrame[] {
    return humanNeutralFrames(joints);
  }

  /**
   * Derive the supplied body's neutral from this request's original inputs.
   *
   * @param _calibration The body, retained in the call signature for compatibility.
   * @param source The body's rings and bind skeleton, read once in this call.
   * @returns The neutral derived from the supplied source.
   */
  export function of(
    _calibration: IAutoMovieHumanBodyCalibration,
    source: IAutoMovieHumanNeutral.OfSource,
  ): IAutoMovieHumanNeutral.IOutput {
    return humanNeutralOf(_calibration, source);
  }

  /**
   * Derive one body's neutral.
   *
   * @param rings The body's skin as rings, which the resting limbs and digits must clear; the chains read are named by {@link READS}.
   * @param joints Its bind skeleton.
   * @returns The neutral skeleton and the turns that reach it.
   */
  export function derive(
    rings: readonly IAutoMovieHumanChainRings[],
    joints: readonly IAutoMovieHumanJointCentres.IJoint[],
  ): IAutoMovieHumanNeutral.IOutput {
    return humanNeutralDerive(rings, joints);
  }
}
