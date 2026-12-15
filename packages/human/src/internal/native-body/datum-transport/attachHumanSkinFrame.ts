import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { AutoMovieHumanSkinDatum } from "../../../generation/body/surface/AutoMovieHumanSkinDatum";
import { humanSkinDatumAttach } from "../../body-surface/skin-datum/humanSkinDatumAttach";
import { humanSkinDatumSkin } from "../../body-surface/skin-datum/humanSkinDatumSkin";

/**
 * Re-attach a skin-mounted child segment (such as an ear anchored at tragion)
 * onto the tissue-scaled host wall at its own station while keeping the child
 * segment's internal scale rigid (`Derived`).
 */
export function attachHumanSkinFrame(
  chain: readonly IAutoMovieHumanSegmentJoint[],
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  segmentName: string,
  wall: AutoMovieHumanSkinDatum.IWall,
): readonly IAutoMovieHumanSegmentJoint[] {
  const frame: IAutoMovieHumanSegmentFrame | undefined =
    frames.get(segmentName);
  if (frame === undefined)
    throw new Error("skin frame attachment requires segment " + segmentName);
  return humanSkinDatumAttach(
    chain,
    frames,
    segmentName,
    humanSkinDatumSkin(frame.origin, wall),
  );
}
