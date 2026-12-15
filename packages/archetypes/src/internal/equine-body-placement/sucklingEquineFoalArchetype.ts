import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/equine/AutoMovieArchetypeEquineExpressionCue";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { udderEquineFoalArchetype } from "./udderEquineFoalArchetype";

/**
 * A foal's suckling: a touching muzzle reach onto the mare's udder over a
 * window.
 */
export function sucklingEquineFoalArchetype<Id extends string, D extends string>(
  mare: AutoMovieArchetypeRide.IRide<Id, D>,
  window: AutoMovieArchetypeEquineExpressionCue.IWindow,
): AutoMovieArchetypeEquineExpressionCue.IReach {
  return {
    kind: "reach",
    act: "suckle",
    gap: 0,
    ...window,
    target: {
      kind: "track",
      at: (t: number): IAutoMovieVector3 => udderEquineFoalArchetype(mare.at(t)),
    },
    around: {
      at: (t: number): AutoMovieArchetypeRide.IPose<Id, D> => mare.at(t),
    },
  };
}
