import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { AutoMovieHumanSkinDatum } from "../../../generation/body/surface/AutoMovieHumanSkinDatum";
import { attachHumanSkinFrame } from "../datum-transport/attachHumanSkinFrame";

/** Re-attach the ear segment onto the scaled head wall at tragion. */
export function humanF1DatumsEar(
  chain: readonly IAutoMovieHumanSegmentJoint[],
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  wall: AutoMovieHumanSkinDatum.IWall,
): readonly IAutoMovieHumanSegmentJoint[] {
  return attachHumanSkinFrame(chain, frames, "ear", wall);
}
