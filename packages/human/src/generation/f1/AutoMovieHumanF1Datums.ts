import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_DATUMS_SKIN } from "../../internal/native-body/f1-datums/HUMAN_F1_DATUMS_SKIN";
import { humanF1DatumsEar } from "../../internal/native-body/f1-datums/humanF1DatumsEar";
import { humanF1DatumsLegOrigin } from "../../internal/native-body/f1-datums/humanF1DatumsLegOrigin";
import { humanF1DatumsPoint } from "../../internal/native-body/f1-datums/humanF1DatumsPoint";
import type { AutoMovieHumanSkinDatum } from "../body/surface/AutoMovieHumanSkinDatum";

/**
 * f1's datums that the native path moved by the trunk's tissue field, each declared as a bone
 * or a skin datum under the one rule of `AutoMovieHumanSkinDatum`:
 *
 * - the leg's path origin is the hip joint centre, a bone datum: the femur's origin, moved only by the chain (its support breadth and
 *   lengths), never by the hip's fat;
 * - tragion, the ear's origin, is a skin datum of the head's wall: the ear (rigid on the head) is re-attached at tragion on the scaled
 *   wall, read at tragion's own station, so the plate, helix, antihelix and concha, stored in the ear's frame, follow it with their
 *   cutter;
 * - `breastFan`, where the breast's band fans against the trunk below the breast's side, and `armpit` are skin datums of the chest wall,
 *   each at its own station (`SKIN`, `point`).
 *
 * A child whose path starts at a joint centre (the arm, the leg) takes its path from the chain; a child that stands on skin (the ear)
 * is re-attached through the chain, so its frame, the datums and paths stored in it and its cutters all follow the parent's frame.
 */
export namespace AutoMovieHumanF1Datums {
  /**
   * The leg's path origin: the hip joint centre, the femur's frame origin at the person's chain and pose.
   */
  export function legOrigin(frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>): AutoMovieVector3Tuple {
    return humanF1DatumsLegOrigin(frames);
  }

  /**
   * The chain with the ear re-attached at tragion on the scaled head wall. At a ratio of one the stored chain is returned.
   */
  export function ear(chain: readonly IAutoMovieHumanSegmentJoint[], frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>, wall: AutoMovieHumanSkinDatum.IWall): readonly IAutoMovieHumanSegmentJoint[] {
    return humanF1DatumsEar(chain, frames, wall);
  }

  /**
   * f1's stored datums that stand on the trunk's skin, not on a bone, each with the anatomy that makes it one. Every other stored datum is
   * a bone datum, a point of its segment's frame. This declaration belongs with the placing table's rows
   * (`AutoMovieHumanF1Placing.POINTS`) once that table carries a datum's kind.
   */
  export const SKIN = HUMAN_F1_DATUMS_SKIN;

  /**
   * A stored datum at a person: a declared skin datum (`SKIN`) on the scaled trunk wall at its own station, any other datum as given.
   */
  export function point(name: string, placed: AutoMovieVector3Tuple, wall: AutoMovieHumanSkinDatum.IWall): AutoMovieVector3Tuple {
    return humanF1DatumsPoint(name, placed, wall);
  }
}
