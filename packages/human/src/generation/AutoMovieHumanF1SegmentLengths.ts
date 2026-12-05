import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1SegmentLengths,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "../internal/calibration/f1-segment-lengths/HUMAN_F1_SEGMENT_LENGTHS_F1";
import { humanF1SegmentLengthsChain } from "../internal/calibration/f1-segment-lengths/humanF1SegmentLengthsChain";
import { humanF1SegmentLengthsElbow } from "../internal/calibration/f1-segment-lengths/humanF1SegmentLengthsElbow";
import { humanF1SegmentLengthsLocal } from "../internal/calibration/f1-segment-lengths/humanF1SegmentLengthsLocal";
import { humanF1SegmentLengthsReference } from "../internal/calibration/f1-segment-lengths/humanF1SegmentLengthsReference";
import { humanF1SegmentLengthsStand } from "../internal/calibration/f1-segment-lengths/humanF1SegmentLengthsStand";
import { humanF1SegmentLengthsStretch } from "../internal/calibration/f1-segment-lengths/humanF1SegmentLengthsStretch";

/**
 * f1's segment lengths as working fields (#3172) and the chain they make: each length moves the joint at its segment's far end, so the
 * joint centres, the relative frames and every datum stored past it follow (`AutoMovieHumanSegmentScaling`). The law is the limb law's
 * (`test/src/reference-conics/FamilyConicLimbLaw.ts`, `chainWith`, `extremityFrames`), proved on f1 in step 2 of #3151.
 *
 * Every length is a joint-centre distance of the bind skeleton in millimetres, a rigid quantity of the segment that no posture changes.
 * f1's values are read from her chain (`AutoMovieHumanF1Placing.CHAIN`, the reference rig's bind joints re-based), never stored here, so
 * `reference()` is f1 exactly and `chain(reference())` is the stored chain itself. A published landmark length differs from its joint
 * centre length by the landmark-to-centre offsets (de Leva 1996, `docs/anatomy/skeleton.md`): ANSUR II acromion-radiale is the upper arm
 * from the acromion to radiale, ISO 7250-1 6.3.1 hand length is stylion to dactylion III, ISO 8559-1 5.5.5 foot length is pternion to the
 * longest toe's tip; their conversion is a separate input adapter, not this law.
 */
export namespace AutoMovieHumanF1SegmentLengths {
  /**
   * f1's own lengths, read from her chain and datums.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Each length is the norm or projection of the stored offset its definition names.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One reading per field.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No length is a stored literal; an absent joint is refused.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work over the chain.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one plain record.
   */
  export function reference(): IAutoMovieHumanF1SegmentLengths.IFields {
    return humanF1SegmentLengthsReference();
  }

  /** f1's lengths, read once. */
  export const F1 = HUMAN_F1_SEGMENT_LENGTHS_F1;

  /**
   * The chain at a person's lengths: each long bone's far joint scaled by its length's ratio, the digits' and toes' first joints and the
   * datums stored in the hand and the foot scaled along and across them, each finger's later joints by its bones' ratios and each toe's
   * by the foot's length. The trunk's and the neck's lengths move suprasternale and the head along the trunk's path, and the thorax's
   * children below suprasternale follow the trunk's material map (`AutoMovieHumanF1TrunkLength`). The pelvis then stands the figure on
   * the floor (`stand`). f1's lengths return the stored chain itself.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The limb law's chain: a segment's length moves its far joint along the segment; the hand's and the foot's spread their children by along and across ratios.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One scale table handed to the shared chain edit.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nonpositive lengths are refused by the edit; rotations are never touched.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the chain's length.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work An unchanged person borrows the stored chain.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns the stored chain or one edited array.
   */
  export function chain(
    fields: IAutoMovieHumanF1SegmentLengths.IFields,
    base: readonly IAutoMovieHumanSegmentJoint[] | undefined = undefined,
  ): readonly IAutoMovieHumanSegmentJoint[] {
    return humanF1SegmentLengthsChain(fields, base);
  }

  /**
   * The chain standing on the floor: its root, the pelvis, moved along the vertical so the ankle's centre keeps f1's height over the floor.
   * The pelvis's height is derived, not stored. Below the ankle the foot's joints and datums spread along and across its sole, never off
   * it, so the sole stays on the floor with the ankle; a longer or shorter leg moves the pelvis, not the feet. A chain whose ankle stands
   * at f1's height is returned as given.
   *
   * @param chain The person's chain after its segment lengths.
   * @returns The chain with its root at the person's height.
   */
  export function stand(
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ): readonly IAutoMovieHumanSegmentJoint[] {
    return humanF1SegmentLengthsStand(chain);
  }

  /**
   * A stored datum's local coordinates at a person's lengths: a datum of the hand or the foot spread with its segment, a digit's end by its
   * last bone's ratio (a toe's by the foot's length); every other datum as stored.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The limb law's `extremityFrames.local`, so paths ending in the hand, the foot and the digits follow their segments.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One branch per kind of segment.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An unknown datum is refused.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The stored local is borrowed at ratio one.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one point.
   */
  export function local(
    fields: IAutoMovieHumanF1SegmentLengths.IFields,
    name: string,
  ): AutoMovieVector3Tuple {
    return humanF1SegmentLengthsLocal(fields, name);
  }

  /**
   * How much the foot's own spread stretches a direction that stands on it.
   *
   * A toe's sections are carried by the foot's spread, as its first joint is. MakeHuman's foot breadth target
   * (`feet/l-foot-scale-horiz-decr.target`) is one lateral scale of the foot with its toes: a linear field fits its 1143 displacements
   * within 0.0117 of their 0.084 rms, the rest being its fade above the ankle, and its length target fits within 2 %. Left at their own
   * size, toes 10 % closer together ran into each other.
   *
   * @param fields The person's lengths.
   * @param direction The unit direction, in the foot's frame.
   * @returns The stretched direction's length; exactly one at f1's lengths.
   */
  export function stretch(fields: IAutoMovieHumanF1SegmentLengths.IFields, direction: AutoMovieVector3Tuple): number {
    return humanF1SegmentLengthsStretch(fields, direction);
  }

  /**
   * The elbow's centre at a person's upper arm, in the humerus's frame: on the line from the arm path's shoulder turn (`armTurn`, a datum
   * the humerus carries) through f1's elbow, at the upper arm's length from the glenohumeral centre.
   *
   * The arm's skin root, the armscye, is levelled in the arm's caliper frame at station 42 of its path, inside the shoulder turn's
   * window, and the turn's angle is set by the run from `armTurn` to the elbow. `armTurn` stands 22 mm off the line from the
   * glenohumeral centre to the elbow, so an elbow moved along the humerus turned that run by 0.4 degrees at a tenth more length, the frame
   * at station 42 tilted with it, and the armscye's level solve refused the arm on its fold arc under the arm
   * (`docs/techniques/centres-and-paths.md`). Moved along the run, the turn keeps its angle, the root keeps its frame, and the upper
   * arm keeps its length exactly; the humerus turns by the same 0.4 degrees instead, a posture the bind's rest angle absorbs.
   *
   * @param offset f1's elbow offset in the humerus's frame, mm.
   * @param length The person's upper arm, glenohumeral centre to elbow centre, mm.
   * @returns The person's elbow offset.
   */
  export function elbow(
    offset: AutoMovieVector3Tuple,
    length: number,
  ): AutoMovieVector3Tuple {
    return humanF1SegmentLengthsElbow(offset, length);
  }
}
