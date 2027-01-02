import type { IAutoMoviePartPort } from "@automovie/interface";

import type { IObjectPart } from "./IObjectPart";

/** The local frame shared by the placement rules for ports and sites. */
export function placedFrame(placed: IObjectPart.IPlaced): IAutoMoviePartPort["frame"] {
  const xyz: IObjectPart.Point = placed.at ?? [0, 0, 0];
  const turn = placed.facing ?? (placed.turns ? { turns: placed.turns } : placed.turn);
  return turn !== undefined && "turns" in turn
    ? { type: "turns", xyz, ...turn }
    : turn !== undefined && "out" in turn
      ? { type: "facing", xyz, ...turn }
      : { xyz, xyzw: turn ?? [0, 0, 0, 1] };
}
