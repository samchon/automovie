import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type { IAutoMovieHumanF1Placing } from "../f1-contracts/IAutoMovieHumanF1Placing";
import { humanSegmentFrameToWorldDirection } from "../../kinematics/segment-frame/humanSegmentFrameToWorldDirection";
import type { IHumanPlacingTable } from "./IHumanPlacingTable";
import { resolveHumanPlacementFrame } from "./resolveHumanPlacementFrame";

/**
 * Map a named segment-local direction into figure-world coordinates via `A q`
 * (`Derived`: `SO(3)` rotation action preserving vector norm and orientation).
 */
export function resolveHumanPlacementDirection(
  table: IHumanPlacingTable,
  name: string,
  frames: IAutoMovieHumanF1Placement.IFrames,
): AutoMovieVector3Tuple {
  const placed: IAutoMovieHumanF1Placing.IPlaced | undefined =
    table.directions[name];
  if (placed === undefined)
    throw new Error("placement has no direction " + name);
  return humanSegmentFrameToWorldDirection(
    resolveHumanPlacementFrame(placed.frame, frames),
    placed.local,
  );
}
