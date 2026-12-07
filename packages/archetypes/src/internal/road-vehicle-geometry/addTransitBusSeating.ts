import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { TRANSIT_BUS_BACK_HEIGHT } from "./TRANSIT_BUS_BACK_HEIGHT";
import { TRANSIT_BUS_SEAT } from "./TRANSIT_BUS_SEAT";
import { TRANSIT_BUS_SEAT_DEPTH } from "./TRANSIT_BUS_SEAT_DEPTH";
import { TRANSIT_BUS_SEAT_HEIGHT } from "./TRANSIT_BUS_SEAT_HEIGHT";
import { TRANSIT_BUS_SEAT_WIDTH } from "./TRANSIT_BUS_SEAT_WIDTH";
import type { TransitBusBuilder } from "./TransitBusBuilder";

/**
 * Adds forward-facing passenger rows and the aisle-side seat contact in
 * bus-local metres.
 */
export function addTransitBusSeating(
  builder: TransitBusBuilder,
  floor: number,
  aisle: number,
  support: AutoMovieArchetypeBuilder.IOptions,
): void {
  for (const z of [-2.42, -1.57, -0.72, 0.13, 0.98, 1.83, 2.68])
    addSeatRow(1, z);
  for (const z of [-2.42, 0.98, 1.83, 2.68]) addSeatRow(-1, z);
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        aisle / 2 + TRANSIT_BUS_SEAT_WIDTH / 2,
        floor + TRANSIT_BUS_SEAT_HEIGHT,
        0.98,
      ),
    ),
    extent: null,
    width: TRANSIT_BUS_SEAT_WIDTH,
    depth: TRANSIT_BUS_SEAT_DEPTH,
    back: TRANSIT_BUS_BACK_HEIGHT,
  });

  /**
   * Adds a forward-facing pair with its front edge at frontZ.
   */
  function addSeatRow(side: -1 | 1, frontZ: number): void {
    const key: string = (side === -1 ? "curb-" : "street-") + frontZ;
    const backZ: number = frontZ - TRANSIT_BUS_SEAT_DEPTH;
    const x: number = side * (aisle / 2 + TRANSIT_BUS_SEAT_WIDTH);
    const y: number = floor + TRANSIT_BUS_SEAT_HEIGHT;
    builder.box(
      key + "-support",
      AutoMovieEngineVector3.create(0.1, TRANSIT_BUS_SEAT_HEIGHT - 0.06, 0.26),
      AutoMovieEngineVector3.create(
        x,
        (floor + y - 0.06) / 2,
        (frontZ + backZ) / 2,
      ),
      support,
    );
    for (const seat of [-1, 1] as const) {
      const centre: number = x + (seat * TRANSIT_BUS_SEAT_WIDTH) / 2;
      const width: number =
        side === seat ? TRANSIT_BUS_SEAT_WIDTH - 0.012 : TRANSIT_BUS_SEAT_WIDTH;
      builder.box(
        key + "-cushion-" + seat,
        AutoMovieEngineVector3.create(width, 0.06, TRANSIT_BUS_SEAT_DEPTH),
        AutoMovieEngineVector3.create(centre, y - 0.03, (frontZ + backZ) / 2),
        TRANSIT_BUS_SEAT,
      );
      builder.box(
        key + "-back-" + seat,
        AutoMovieEngineVector3.create(width, TRANSIT_BUS_BACK_HEIGHT, 0.07),
        AutoMovieEngineVector3.create(
          centre,
          y + TRANSIT_BUS_BACK_HEIGHT / 2,
          backZ - 0.035,
        ),
        TRANSIT_BUS_SEAT,
      );
    }
  }
}
