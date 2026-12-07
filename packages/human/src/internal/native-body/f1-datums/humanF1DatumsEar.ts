import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { AutoMovieHumanSkinDatum } from "../../../generation/AutoMovieHumanSkinDatum";
import { humanSkinDatumAttach } from "../../body-surface/skin-datum/humanSkinDatumAttach";
import { humanSkinDatumSkin } from "../../body-surface/skin-datum/humanSkinDatumSkin";

/**
 * The chain with the ear re-attached at tragion on the scaled head wall. At a ratio of one the stored chain is returned.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Tragion (the ear frame's origin, Farkas's tragus landmark) is a skin datum: moved by the wall's ratio at its own station, the ear's offset in the head frame follows.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One skin map and one re-attachment.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts The ratio is read at tragion, not at the plate's first centre; the ear's size is not scaled by the head's caliper.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work plus one chain pass.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work An unchanged wall borrows the given chain.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns the given chain or one edited array.
 */
export function humanF1DatumsEar(chain: readonly IAutoMovieHumanSegmentJoint[], frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>, wall: AutoMovieHumanSkinDatum.IWall): readonly IAutoMovieHumanSegmentJoint[] {
  const ear: IAutoMovieHumanSegmentFrame | undefined = frames.get("ear");
  if (ear === undefined) throw new Error("the ear's attachment needs the ear's frame");
  return humanSkinDatumAttach(
    chain,
    frames,
    "ear",
    humanSkinDatumSkin(ear.origin, wall),
  );
}
