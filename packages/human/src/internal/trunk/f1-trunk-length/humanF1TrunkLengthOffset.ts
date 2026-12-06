import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { HUMAN_F1_TRUNK_LENGTH_TANGENT } from "./HUMAN_F1_TRUNK_LENGTH_TANGENT";
import { humanSegmentFrameToLocalDirection } from "../../kinematics/segment-frame/humanSegmentFrameToLocalDirection";


/**
 * A trunk segment's offset at a person's length: the thorax's from the pelvis
 * (`pelvisToThorax`) or the head's from the thorax (`thoraxToHead`). Its part
 * along the trunk path is solved so the offset's length is the field, and
 * its part square to the path is kept.
 *
 * @param segment The segment whose offset it is, `thorax` or `head`.
 * @param offset F1's stored offset in the parent's frame, mm.
 * @param length The person's length, mm.
 * @returns The person's offset, or the stored one when the length is f1's.
 */
export function humanF1TrunkLengthOffset(
  segment: "thorax" | "head",
  offset: AutoMovieVector3Tuple,
  length: number,
): AutoMovieVector3Tuple {
  const tangent: AutoMovieVector3Tuple = humanSegmentFrameToLocalDirection(
    humanF1PlacementFrame(
      segment === "thorax" ? "pelvis" : "thorax",
    ),
    HUMAN_F1_TRUNK_LENGTH_TANGENT,
  );
  const along: number = AutoMovieEngineSolidVector.dot(offset, tangent);
  const square: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    offset,
    AutoMovieEngineSolidVector.scale(tangent, along),
  );
  const across: number = AutoMovieEngineSolidVector.dot(square, square);
  if (length * length <= across)
    throw new Error(
      segment +
        " length " +
        length +
        " mm is shorter than its offset square to the trunk path",
    );
  const next: number = Math.sqrt(length * length - across);
  return next === along
    ? offset
    : AutoMovieEngineSolidVector.add(
        square,
        AutoMovieEngineSolidVector.scale(tangent, next),
      );
}
