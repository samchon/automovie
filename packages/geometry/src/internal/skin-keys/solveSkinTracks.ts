import type { IAutoMovieSkinTrack } from "@automovie/interface";

import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IModelSkin } from "./IModelSkin";
import type { ISolvedSkin } from "./ISolvedSkin";

/** Solve the model once, keeping the wearer's unrounded surface for its clothes. */
export function solveSkinTracks(
  skins: readonly IModelSkin[],
  posed: IPosedRig,
  retain?: (skin: IModelSkin, solved: ISolvedSkin) => void,
): IAutoMovieSkinTrack[] {
  const tracks: IAutoMovieSkinTrack[] = [];
  for (const skin of skins) {
    const solved = skin.solve(posed);
    retain?.(skin, solved);
    const track: IAutoMovieSkinTrack = {
      part: skin.part,
      reach: skin.reach,
      keys: [{ second: 0, surface: skin.shade(posed, solved) }],
    };
    if (skin.split) tracks.push(...skin.split(track));
    else tracks.push(track);
  }
  return tracks;
}
