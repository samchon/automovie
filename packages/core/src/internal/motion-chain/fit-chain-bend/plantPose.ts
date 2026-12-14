import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IWorkspace } from "../prepare-chain-fit/IWorkspace";
import type { IPlantCandidate } from "./IPlantCandidate";

/**
 * Only the final selected clamped pair needs the source's ordered
 * unrelated-joint prefix.
 */
export function plantPose(
  props: IAutoMovieFitChainToTargetProps,
  workspace: IWorkspace,
  candidate: IPlantCandidate,
): IAutoMoviePose {
  return candidate.kind === "source"
    ? props.pose
    : workspace.pose(candidate.upper, candidate.lower);
}
