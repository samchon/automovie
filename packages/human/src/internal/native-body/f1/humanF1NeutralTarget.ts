import type { AutoMovieMatrix3Tuple, IAutoMovieHumanF1, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { HUMAN_F1_LAYER_MM } from "./HUMAN_F1_LAYER_MM";
import { HUMAN_F1_PLACEMENT_BOUND } from "../f1-placement/HUMAN_F1_PLACEMENT_BOUND";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import { humanF1NeutralShoulderRotation } from "../../arm/f1-neutral-shoulder/humanF1NeutralShoulderRotation";
import { humanF1NeutralThumbRotation } from "../../digit/f1-neutral-thumb/humanF1NeutralThumbRotation";


/**
 * The bound joints' rotations at the neutral
 * (`AutoMovieHumanF1Placement.BOUND`): each at the identity, the Neutral-0 of
 * its ISB frames, but the toes, which keep their reference rotations, the
 * shoulder, abducted until the arm rests clear of the hip
 * (`AutoMovieHumanF1NeutralShoulder`), and the thumb's carpometacarpal adducted as near the index metacarpal as its skin
 * allows (`AutoMovieHumanF1NeutralThumb`, read on the built skins). The skin
 * built at `AutoMovieHumanF1Placement.NEUTRAL` moves to them by
 * `AutoMovieHumanF1Bind`.
 *
 * @param built The assembly at `AutoMovieHumanF1Placement.NEUTRAL`.
 * @returns Each bound joint's rotation on its parent.
 * @evidence contracts/development/implementation.md#principled-implementation The hinge's Neutral-0 identity and the rig's adduction rule on the skins this assembly emits.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One rotation per bound joint, prepared once.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No stored angle; an unbound joint is refused.
 * @evidence contracts/development/common.md#meaningful-documentation Names the pose premise and the consumer.
 * @evidence contracts/development/implementation.md#efficient-algorithms The thumb rule's two lofts, once.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The caller passes the assembly it realizes.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure retains one matrix.
 */
export function humanF1NeutralTarget(
  built: IAutoMovieHumanF1.IAssembly,
): (name: string) => AutoMovieMatrix3Tuple {
  const thumb: AutoMovieMatrix3Tuple = humanF1NeutralThumbRotation(
    built,
    HUMAN_F1_LAYER_MM,
  );
  const shoulder: AutoMovieMatrix3Tuple =
    humanF1NeutralShoulderRotation(
      built,
      HUMAN_SEGMENT_FRAME_IDENTITY,
      HUMAN_F1_LAYER_MM,
    );
  return (name: string): AutoMovieMatrix3Tuple => {
    if (name === "thumb.metacarpal") return thumb;
    if (name === "humerus") return shoulder;
    // The toes keep the standing reference's floor contact: their reference rotation.
    if (/toe\.(proximal|distal)$/.test(name))
      return HUMAN_F1_PLACING_CHAIN.find(
        (segment: IAutoMovieHumanSegmentJoint): boolean =>
          segment.name === name,
      )!.rotation;
    if (HUMAN_F1_PLACEMENT_BOUND.includes(name))
      return HUMAN_SEGMENT_FRAME_IDENTITY;
    throw new Error("f1 neutral: " + name + " is not a bound joint");
  };
}
