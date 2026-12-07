import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanF1Placing,
} from "@automovie/interface";

import { humanSegmentFrameToWorldDirection } from "../../kinematics/segment-frame/humanSegmentFrameToWorldDirection";
import { HUMAN_F1_PLACING_DIRECTIONS } from "../f1-placing/HUMAN_F1_PLACING_DIRECTIONS";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";
import { humanF1PlacementFrame } from "./humanF1PlacementFrame";

/** A stored direction in the figure's frame: `A q` in its segment's frame. */
export function humanF1PlacementDirection(
  name: string,
  at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE,
): AutoMovieVector3Tuple {
  const placed: IAutoMovieHumanF1Placing.IPlaced | undefined =
    HUMAN_F1_PLACING_DIRECTIONS[name];
  if (placed === undefined) throw new Error("f1 has no direction " + name);
  return humanSegmentFrameToWorldDirection(
    humanF1PlacementFrame(placed.frame, at),
    placed.local,
  );
}
