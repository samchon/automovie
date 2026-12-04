import type { AutoMovieVector3Tuple, IAutoMovieHumanFootBody, IAutoMovieHumanFootFrame, IAutoMovieHumanFootMalleolusBump, IAutoMovieHumanFootMalleolusWindow, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";
import { AutoMovieHumanFootMalleolusBump } from "../../../generation/AutoMovieHumanFootMalleolusBump";
import { AutoMovieHumanFootMalleolusWindow } from "../../../generation/AutoMovieHumanFootMalleolusWindow";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";

export function of(
  which: "lateral" | "medial",
  frame: IAutoMovieHumanFootFrame.IFrame,
  body: IAutoMovieHumanFootBody.IBody,
  sign: 1 | -1,
  side: "left" | "right",
): IAutoMovieLoftRelief {
  const m: { height: number; prominence: number; radius: number } =
    AutoMovieHumanFootPrior.PRIOR.malleoli[which];
  const place: IAutoMovieHumanFootMalleolusWindow.IPlace =
    AutoMovieHumanFootMalleolusWindow.of({
      frame,
      body,
      which,
      height: m.height,
      radius: m.radius,
      sign,
    });
  const bump: IAutoMovieHumanFootMalleolusBump.IBump =
    AutoMovieHumanFootMalleolusBump.of(m.prominence);
  const outward: AutoMovieVector3Tuple =
    which === "lateral"
      ? frame.lateral
      : AutoMovieHumanFootGeometry.scale(frame.lateral, -1);
  return {
    name: `foot.${side}.malleolus.${which}`,
    stations: { start: place.stations[0], end: place.stations[1] },
    phases: { start: place.phases[0], end: place.phases[1] },
    axis: AutoMovieHumanFootGeometry.sided(outward, sign),
    rows: bump.rows,
    columns: bump.columns,
    heights: bump.heights,
  };
}
