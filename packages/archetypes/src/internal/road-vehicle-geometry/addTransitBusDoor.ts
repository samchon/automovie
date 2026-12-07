import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { UP } from "../world-axes/UP";
import type { ITransitBusDoorBay } from "./ITransitBusDoorBay";
import { TRANSIT_BUS_BODY } from "./TRANSIT_BUS_BODY";
import { TRANSIT_BUS_CEILING } from "./TRANSIT_BUS_CEILING";
import { TRANSIT_BUS_DOOR_HEIGHT } from "./TRANSIT_BUS_DOOR_HEIGHT";
import { TRANSIT_BUS_FLOOR } from "./TRANSIT_BUS_FLOOR";
import { TRANSIT_BUS_GLASS } from "./TRANSIT_BUS_GLASS";
import { TRANSIT_BUS_HALF_WIDTH } from "./TRANSIT_BUS_HALF_WIDTH";
import { TRANSIT_BUS_LEAF } from "./TRANSIT_BUS_LEAF";
import { TRANSIT_BUS_RAIL } from "./TRANSIT_BUS_RAIL";
import { TRANSIT_BUS_WALL } from "./TRANSIT_BUS_WALL";
import type { TransitBusBuilder } from "./TransitBusBuilder";

/** Adds the coupled pair, its geometric clear opening and passenger contacts. */
export function addTransitBusDoor(
  builder: Pick<TransitBusBuilder, "box" | "rod" | "affordance">,
  bay: Readonly<ITransitBusDoorBay>,
): void {
  const x: number = -TRANSIT_BUS_HALF_WIDTH + TRANSIT_BUS_WALL + 0.035;
  const paneHeight: number = TRANSIT_BUS_DOOR_HEIGHT - 1.1;
  for (const dir of [-1, 1] as const) {
    const slider: ITransitBusDoorBay["leader" | "follower"] =
      dir === 1 ? bay.leader : bay.follower;
    const z: number = bay.z + (dir * TRANSIT_BUS_LEAF) / 2;
    const panel: string = slider + "-panel";
    const pane: string = slider + "-window";
    const cap: string = slider + "-cap";
    builder.box(
      panel,
      AutoMovieEngineVector3.create(0.035, 0.98, TRANSIT_BUS_LEAF),
      AutoMovieEngineVector3.create(x, TRANSIT_BUS_FLOOR + 0.49, z),
      TRANSIT_BUS_BODY,
    );
    builder.box(
      pane,
      AutoMovieEngineVector3.create(0.035, paneHeight, TRANSIT_BUS_LEAF),
      AutoMovieEngineVector3.create(
        x,
        TRANSIT_BUS_FLOOR + 0.98 + paneHeight / 2,
        z,
      ),
      TRANSIT_BUS_GLASS,
    );
    builder.box(
      cap,
      AutoMovieEngineVector3.create(0.035, 0.12, TRANSIT_BUS_LEAF),
      AutoMovieEngineVector3.create(
        x,
        TRANSIT_BUS_FLOOR + TRANSIT_BUS_DOOR_HEIGHT - 0.06,
        z,
      ),
      TRANSIT_BUS_BODY,
    );
    builder.affordance({
      id: slider,
      kind: "slider",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(x, TRANSIT_BUS_FLOOR, z),
        UP,
        AutoMovieEngineVector3.create(0, 0, dir),
      ),
      extent: null,
      travel: TRANSIT_BUS_LEAF,
      parts: [panel, pane, cap],
      ...(dir === -1
        ? { follows: { type: "ratio" as const, id: bay.leader, ratio: 1 } }
        : {}),
    });
  }

  const threshold: number = 0.39;
  builder.affordance({
    id: bay.aperture,
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        -TRANSIT_BUS_HALF_WIDTH,
        TRANSIT_BUS_FLOOR,
        bay.z,
      ),
      UP,
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    width: 2 * TRANSIT_BUS_LEAF,
    height: TRANSIT_BUS_DOOR_HEIGHT,
  });
  builder.affordance({
    id: bay.threshold,
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        -TRANSIT_BUS_HALF_WIDTH + threshold / 2,
        TRANSIT_BUS_FLOOR,
        bay.z,
      ),
    ),
    extent: null,
    width: threshold,
    depth: 2 * TRANSIT_BUS_LEAF,
  });

  // Place the stanchion beyond the doorway's projection into the vestibule.
  const railX: number = -0.63;
  const railZ: number = bay.z + bay.railDirection * (TRANSIT_BUS_LEAF + 0.18);
  const diameter: number = 1.375 * AutoMovieArchetypeUnits.INCH;
  builder.rod(
    bay.rail + "-pole",
    diameter / 2,
    AutoMovieEngineVector3.create(railX, TRANSIT_BUS_FLOOR, railZ),
    AutoMovieEngineVector3.create(railX, TRANSIT_BUS_CEILING, railZ),
    TRANSIT_BUS_RAIL,
  );
  builder.affordance({
    id: bay.rail,
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        railX,
        (TRANSIT_BUS_CEILING + TRANSIT_BUS_FLOOR) / 2,
        railZ,
      ),
      AutoMovieEngineVector3.create(1, 0, 0),
      UP,
    ),
    extent: null,
    grip: "power",
    aperture: diameter,
    length: TRANSIT_BUS_CEILING - TRANSIT_BUS_FLOOR,
  });
}
