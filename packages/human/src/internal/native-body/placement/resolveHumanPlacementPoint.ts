import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type { IAutoMovieHumanF1Placing } from "../f1-contracts/IAutoMovieHumanF1Placing";
import { humanSegmentFrameToWorld } from "../../kinematics/segment-frame/humanSegmentFrameToWorld";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { resolveHumanPlacementFrame } from "./resolveHumanPlacementFrame";

/**
 * Map a named segment-local point into figure-world millimetres via rigid
 * body transport `p = o + A q` (`Derived`: exact `SE(3)` point action).
 */
export function resolveHumanPlacementPoint(
  table: IHumanPlacingTable,
  name: string,
  frames: IAutoMovieHumanF1Placement.IFrames,
  locals?: IAutoMovieHumanF1Placement.ILocals,
): AutoMovieVector3Tuple {
  const placed: IAutoMovieHumanF1Placing.IPlaced | undefined =
    table.points[name];
  if (placed === undefined) throw new Error("placement has no point " + name);
  return humanSegmentFrameToWorld(
    resolveHumanPlacementFrame(placed.frame, frames),
    locals === undefined ? placed.local : locals(name),
  );
}
