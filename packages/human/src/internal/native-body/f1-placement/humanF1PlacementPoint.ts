import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanF1Placing,
} from "@automovie/interface";

import { humanSegmentFrameToWorld } from "../../kinematics/segment-frame/humanSegmentFrameToWorld";
import { HUMAN_F1_PLACING_POINTS } from "../f1-placing/HUMAN_F1_PLACING_POINTS";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";
import { humanF1PlacementFrame } from "./humanF1PlacementFrame";

/** A stored point in the figure's frame, mm: `o + A q` in its segment's frame, `q` the stored coordinates or the person's (`locals`). */
export function humanF1PlacementPoint(name: string, at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE, locals?: IAutoMovieHumanF1Placement.ILocals): AutoMovieVector3Tuple {
  const placed: IAutoMovieHumanF1Placing.IPlaced | undefined = HUMAN_F1_PLACING_POINTS[name];
  if (placed === undefined) throw new Error("f1 has no point " + name);
  return humanSegmentFrameToWorld(
    humanF1PlacementFrame(placed.frame, at),
    locals === undefined ? placed.local : locals(name),
  );
}
