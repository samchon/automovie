import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootBody,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootMalleolusBump,
  IAutoMovieHumanFootMalleolusWindow,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanFootGeometrySided } from "../foot-geometry/humanFootGeometrySided";
import { humanFootMalleolusBumpOf } from "../foot-malleolus-bump/humanFootMalleolusBumpOf";
import { humanFootMalleolusWindowOf } from "../foot-malleolus-window/humanFootMalleolusWindowOf";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * A malleolus's window.
 *
 * @param which The lateral or the medial malleolus.
 * @param frame The foot's frame.
 * @param body The foot's body.
 * @param sign 1 for the left foot, -1 for the right.
 * @param side Which foot.
 * @returns The relief window.
 */
export function humanFootMalleolusOf(
  which: "lateral" | "medial",
  frame: IAutoMovieHumanFootFrame.IFrame,
  body: IAutoMovieHumanFootBody.IBody,
  sign: 1 | -1,
  side: "left" | "right",
): IAutoMovieLoftRelief {
  const m: { height: number; prominence: number; radius: number } =
    HUMAN_FOOT_PRIOR_PRIOR.malleoli[which];
  const place: IAutoMovieHumanFootMalleolusWindow.IPlace =
    humanFootMalleolusWindowOf({
      frame,
      body,
      which,
      height: m.height,
      radius: m.radius,
      sign,
    });
  const bump: IAutoMovieHumanFootMalleolusBump.IBump =
    humanFootMalleolusBumpOf(m.prominence);
  const outward: AutoMovieVector3Tuple =
    which === "lateral"
      ? frame.lateral
      : AutoMovieEngineSolidVector.scale(frame.lateral, -1);
  return {
    name: `foot.${side}.malleolus.${which}`,
    stations: { start: place.stations[0], end: place.stations[1] },
    phases: { start: place.phases[0], end: place.phases[1] },
    axis: humanFootGeometrySided(outward, sign),
    rows: bump.rows,
    columns: bump.columns,
    heights: bump.heights,
  };
}
