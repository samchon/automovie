import { AutoMovieEngineVector3 } from "@automovie/engine";

import { TRANSIT_BUS_DARK } from "./TRANSIT_BUS_DARK";
import { TRANSIT_BUS_DECK_DEPTH } from "./TRANSIT_BUS_DECK_DEPTH";
import { TRANSIT_BUS_FLOOR } from "./TRANSIT_BUS_FLOOR";
import { TRANSIT_BUS_HALF_WIDTH } from "./TRANSIT_BUS_HALF_WIDTH";
import { TRANSIT_BUS_WELL_WIDTH } from "./TRANSIT_BUS_WELL_WIDTH";
import type { TransitBusBuilder } from "./TransitBusBuilder";

/** Extends the deck to both side walls where no tyre crosses floor height. */
export function addTransitBusDeck(
  builder: Pick<TransitBusBuilder, "box">,
  start: number,
  end: number,
  id: string,
): void {
  for (const side of [-1, 1] as const)
    builder.box(
      "deck-edge-" + id + "-" + side,
      AutoMovieEngineVector3.create(TRANSIT_BUS_WELL_WIDTH, TRANSIT_BUS_DECK_DEPTH, end - start),
      AutoMovieEngineVector3.create(
        side * (TRANSIT_BUS_HALF_WIDTH - TRANSIT_BUS_WELL_WIDTH / 2),
        TRANSIT_BUS_FLOOR - TRANSIT_BUS_DECK_DEPTH / 2,
        (start + end) / 2,
      ),
      TRANSIT_BUS_DARK,
    );
}
