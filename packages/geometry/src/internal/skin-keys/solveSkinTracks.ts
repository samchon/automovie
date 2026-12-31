import type { IAutoMovieResolvedBone, IAutoMovieSkinTrack } from "@automovie/interface";

import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IModelSkin } from "./IModelSkin";
import type { ISolvedSkin } from "./ISolvedSkin";
import { roundSolvedSkin } from "./roundSolvedSkin";

/** Solve the model once, keeping the wearer's unrounded surface for its clothes. */
export function solveSkinTracks(
  skins: readonly IModelSkin[],
  posed: IPosedRig,
  retain?: (
    skin: IModelSkin,
    solved: ISolvedSkin,
    weights: readonly number[] | undefined,
  ) => void,
  bones?: readonly IAutoMovieResolvedBone[],
): IAutoMovieSkinTrack[] {
  const tracks: IAutoMovieSkinTrack[] = [];
  for (const skin of skins) {
    const weights = retain ? skin.weigh?.(posed) : undefined;
    const solved = skin.draw(posed, weights, bones);
    retain?.(skin, solved, weights);
    const track: IAutoMovieSkinTrack = {
      part: skin.part,
      reach: skin.reach,
      keys: [{ second: 0, surface: roundSolvedSkin(solved) }],
    };
    if (skin.split) tracks.push(...skin.split(track));
    else tracks.push(track);
  }
  return tracks;
}
