import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { difference } from "../authored-measures/difference";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeThrowingCircle.Dimension;

/** A runway's ends set the sector. A circle states it and may carry a stop board. */
export function throwingSector(
  runway: boolean,
  stopBoard: boolean,
): NonNullable<IAutoMovieModelDraw<Dimension>["laws"]> {
  if (runway)
    return {
      halfWidth: scaled(0.5, quantity<Dimension>("width")),
      arcReach: { type: "offset", distance: "radius", perpendicular: "halfWidth", sense: "positive" },
      halfSector: { type: "inclination", rise: "halfWidth", run: "arcReach" },
      arcEnd: difference(90, quantity<Dimension>("halfSector")),
    };
  const radius = scaled(0.5, quantity<Dimension>("diameter"));
  return {
    halfSector: scaled(0.5, quantity<Dimension>("sector")),
    // Estimated room from the circle or its stop board to the lines, metres.
    sectorNear: sum(stopBoard ? sum(radius, quantity<Dimension>("stopWidth")) : radius, 0.13),
    ...(stopBoard ? {
      stopEnd: difference(90, scaled(0.5, quantity<Dimension>("stopSpan"))),
      stopChord: projected("diameter", "stopEnd"),
    } : {}),
  };
}
