import type { IAutoMovieHumanSegmentFrame, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanSkinDatum } from "../../../generation/AutoMovieHumanSkinDatum";

export function ear(chain: readonly IAutoMovieHumanSegmentJoint[], frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>, wall: AutoMovieHumanSkinDatum.IWall): readonly IAutoMovieHumanSegmentJoint[] {
  const ear: IAutoMovieHumanSegmentFrame | undefined = frames.get("ear");
  if (ear === undefined) throw new Error("the ear's attachment needs the ear's frame");
  return AutoMovieHumanSkinDatum.attach(
    chain,
    frames,
    "ear",
    AutoMovieHumanSkinDatum.skin(ear.origin, wall),
  );
}
