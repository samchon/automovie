import { AutoMovieEngineVector3 } from "@automovie/engine";

import { TRANSIT_BUS_ARCH_HALF } from "./TRANSIT_BUS_ARCH_HALF";
import { TRANSIT_BUS_ARCH_TOP } from "./TRANSIT_BUS_ARCH_TOP";
import { TRANSIT_BUS_DARK } from "./TRANSIT_BUS_DARK";
import { TRANSIT_BUS_FLOOR } from "./TRANSIT_BUS_FLOOR";
import { TRANSIT_BUS_HALF_WIDTH } from "./TRANSIT_BUS_HALF_WIDTH";
import { TRANSIT_BUS_WALL } from "./TRANSIT_BUS_WALL";
import { TRANSIT_BUS_WELL_WIDTH } from "./TRANSIT_BUS_WELL_WIDTH";
import type { TransitBusBuilder } from "./TransitBusBuilder";

/** Closes the two inboard edges of each wheel arch above the deck. */
export function addTransitBusWheelHousing(
  builder: Pick<TransitBusBuilder, "box">,
  side: -1 | 1,
  z: number,
  id: string,
): void {
  const inset: number = TRANSIT_BUS_HALF_WIDTH - TRANSIT_BUS_WELL_WIDTH;
  const span: number = TRANSIT_BUS_WELL_WIDTH - TRANSIT_BUS_WALL;
  const y: number = (TRANSIT_BUS_FLOOR + TRANSIT_BUS_ARCH_TOP) / 2;
  const height: number = TRANSIT_BUS_ARCH_TOP - TRANSIT_BUS_FLOOR;
  const sheet: number = 0.04;
  const x: number = side * (inset + span / 2);
  builder.box(
    id + "-cover",
    AutoMovieEngineVector3.create(span, sheet, 2 * TRANSIT_BUS_ARCH_HALF),
    AutoMovieEngineVector3.create(x, TRANSIT_BUS_ARCH_TOP - sheet / 2, z),
    TRANSIT_BUS_DARK,
  );
  builder.box(
    id + "-inner",
    AutoMovieEngineVector3.create(
      sheet,
      height - sheet,
      2 * TRANSIT_BUS_ARCH_HALF,
    ),
    AutoMovieEngineVector3.create(side * (inset + sheet / 2), y - sheet / 2, z),
    TRANSIT_BUS_DARK,
  );
  for (const end of [-1, 1] as const)
    builder.box(
      id + "-end-" + end,
      AutoMovieEngineVector3.create(span - sheet, height - sheet, sheet),
      AutoMovieEngineVector3.create(
        x + (side * sheet) / 2,
        y - sheet / 2,
        z + end * (TRANSIT_BUS_ARCH_HALF - sheet / 2),
      ),
      TRANSIT_BUS_DARK,
    );
}
