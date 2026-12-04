import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { addTransitBusSeating } from "../internal/road-vehicle-geometry/addTransitBusSeating";

/** Constructs a low-floor city bus with passenger contacts and door controls. */
export namespace AutoMovieArchetypeTransitBus {
  /**
   * Builds a rigid, two-door low-floor city bus for boarding, standing and
   * seated passenger scenes. The origin is at road height under the center of
   * the body. +Z points forward and −X faces the curb in right-hand traffic.
   * Open either door by advancing its leader to half the doorway width, in
   * metres. The threshold and aisle are level with one another. Board the front
   * door toward +X, travel along the aisle and exit the rear door toward −X.
   *
   * The New Flyer 40-foot Xcelsior supplies the nominal envelope, floor height
   * and wheelbase
   * (https://www.newflyer.com/site-content/uploads/2020/01/NF_Xcelsior_2020-web.pdf).
   * LA Metro's [boarding
   * guide](https://www.metro.net/riding/how-to-ride-metro-bus/) and [rider
   * guide](https://www.metro.net/safety-support/rider-guide/) ground the
   * passenger routes and handhold use. The grasping diameter follows
   * [§1192.29(b)](https://www.access-board.gov/ada/vehicles/subpart-b/).
   *
   * @param params The scene id.
   * @param seed Draws the aisle width in the Xcelsior seat-model range. Omit it
   *   for the nominal 0.59 m aisle.
   * @returns A bus at rest with both passenger doors shut.
   */
  export function create(
    params: AutoMovieArchetypeTransitBus.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeTransitBus.Affordance,
    AutoMovieArchetypeTransitBus.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTransitBus.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "transitBus",
        { aisleWidth: "m" },
        seed,
        {
          aisleWidth: seed === undefined ? 0.59 : undefined,
        },
      );
    const {
      aisleWidth,
    }: Record<AutoMovieArchetypeTransitBus.Dimension, number> = draw.dimensions(
      { aisleWidth: AISLE_BAND },
    );
    const builder: BusBuilder = new AutoMovieArchetypeBuilder({
      id: params.id ?? "transitBus",
      name: "low-floor transit bus",
      material: "steel",
      draw,
    });

    builder.box(
      "deck",
      AutoMovieEngineVector3.create(
        2 * (HALF_WIDTH - WELL_WIDTH),
        DECK_DEPTH,
        2 * END,
      ),
      AutoMovieEngineVector3.create(0, FLOOR - DECK_DEPTH / 2, 0),
      DARK,
    );
    // The center deck stays continuous while the outer strips clear each tyre.
    addDeck(builder, -END, AXLES.rear - ARCH_HALF, "aft");
    addDeck(builder, AXLES.rear + ARCH_HALF, AXLES.front - ARCH_HALF, "mid");
    addDeck(builder, AXLES.front + ARCH_HALF, END, "fore");
    builder.box(
      "roof",
      AutoMovieEngineVector3.create(2 * HALF_WIDTH, 0.27, 2 * END),
      AutoMovieEngineVector3.create(0, CEILING + 0.135, 0),
      BODY,
    );
    builder.box(
      "air-conditioning",
      AutoMovieEngineVector3.create(1.65, ROOF - CEILING - 0.27, 2.6),
      AutoMovieEngineVector3.create(0, (ROOF + CEILING + 0.27) / 2, -1.65),
      BODY,
    );
    for (const end of [-1, 1] as const) {
      const z: number = end * (END - 0.035);
      builder.box(
        "end-lower-" + end,
        AutoMovieEngineVector3.create(2 * HALF_WIDTH, 1.02, 0.07),
        AutoMovieEngineVector3.create(0, FLOOR + 0.51, z),
        BODY,
      );
      builder.box(
        "end-window-" + end,
        AutoMovieEngineVector3.create(
          2 * HALF_WIDTH,
          CEILING - FLOOR - 1.02,
          0.07,
        ),
        AutoMovieEngineVector3.create(0, (CEILING + FLOOR + 1.02) / 2, z),
        GLASS,
      );
      builder.box(
        "bumper-" + end,
        AutoMovieEngineVector3.create(2 * HALF_WIDTH, 0.25, BUMPER),
        AutoMovieEngineVector3.create(0, FLOOR + 0.1, end * (END + BUMPER / 2)),
        DARK,
      );
      for (const side of [-1, 1] as const)
        builder.box(
          "lamp-" + end + "-" + side,
          AutoMovieEngineVector3.create(0.32, 0.15, 0.035),
          AutoMovieEngineVector3.create(
            side * (HALF_WIDTH - 0.33),
            FLOOR + 0.37,
            end * END,
          ),
          end === 1 ? HEADLAMP : TAILLAMP,
        );
    }

    // Mullions, wheel openings and door pockets are fixed to the shell.
    addWall(builder, 1, -END, END, "street");
    addWall(builder, -1, -END, EXIT.z - LEAF, "curb-rear");
    addWall(builder, -1, EXIT.z + LEAF, ENTRY.z - LEAF, "curb-middle");
    addWall(builder, -1, ENTRY.z + LEAF, END, "curb-front");
    builder.box(
      "curb-header",
      AutoMovieEngineVector3.create(
        WALL,
        CEILING - FLOOR - DOOR_HEIGHT,
        2 * END,
      ),
      AutoMovieEngineVector3.create(
        -HALF_WIDTH + WALL / 2,
        (CEILING + FLOOR + DOOR_HEIGHT) / 2,
        0,
      ),
      BODY,
    );
    for (const axle of ["front", "rear"] as const)
      for (const side of [-1, 1] as const) {
        const z: number = AXLES[axle];
        builder.rod(
          "tyre-" + axle + "-" + side,
          RADIUS,
          AutoMovieEngineVector3.create(
            side * (HALF_WIDTH - TYRE_WIDTH - 0.03),
            RADIUS,
            z,
          ),
          AutoMovieEngineVector3.create(side * (HALF_WIDTH - 0.03), RADIUS, z),
          DARK,
        );
        builder.rod(
          "hub-" + axle + "-" + side,
          0.21,
          AutoMovieEngineVector3.create(side * (HALF_WIDTH - 0.04), RADIUS, z),
          AutoMovieEngineVector3.create(side * (HALF_WIDTH - 0.012), RADIUS, z),
          BODY,
        );
        addWheelHousing(builder, side, z, "wheel-housing-" + axle + "-" + side);
      }

    addDoor(builder, ENTRY);
    addDoor(builder, EXIT);

    addTransitBusSeating(builder, FLOOR, aisleWidth, DARK);
    builder.affordance({
      id: "aisle",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, FLOOR, 0),
      ),
      extent: null,
      width: aisleWidth,
      depth: 2 * (END - 0.07),
    });
    return builder.build(27_750 * AutoMovieArchetypeUnits.POUND);
  }

  /* Authorable passenger contacts and door controls in the bus frame. */
  /** Optional scene identifier for the bus. */
  export interface IParams {
    /** Unique in the scene; defaults to `transitBus`. */
    id?: string;
  }

  /** The clear span in metres between the innermost seat edges. */
  export type Dimension = "aisleWidth";

  /**
   * The affordance ids. `+Z` points forward and the curb side is `-X`; each
   * door bay has the same five ids, prefixed `front` or `rear`:
   *
   * - `frontDoor`, `rearDoor`: each bay's leading leaf, a slider whose travel,
   *   one leaf's width, opens it along `+Z`.
   * - `frontDoorFollower`, `rearDoorFollower`: each bay's other leaf, which moves
   *   along `-Z` by the same travel as its leader.
   * - `frontDoorway`, `rearDoorway`: each bay's opening in the curb-side wall, an
   *   aperture two leaves wide and the door's height tall, framed at floor
   *   level with `+Y` up and `+X` along `+Z`.
   * - `frontThreshold`, `rearThreshold`: the floor strip just inside each
   *   doorway, 0.39 m deep and two leaves long, an unrotated surface where a
   *   boarding passenger first steps.
   * - `frontGrabRail`, `rearGrabRail`: the stanchion beside each doorway in the
   *   vestibule, a vertical bar from floor to ceiling held in a power grip
   *   round its 1.375 in; any turn about it is the same grasp.
   * - `aisle`: the centre aisle's floor along the bus, an unrotated surface the
   *   `aisleWidth` across, level with the thresholds, where passengers stand
   *   and walk.
   * - `seat`: a forward-facing passenger seat on the street side (`+X`) next to
   *   the aisle, with a backrest.
   */
  export type Affordance =
    | "frontDoor"
    | "frontDoorFollower"
    | "frontDoorway"
    | "frontThreshold"
    | "frontGrabRail"
    | "rearDoor"
    | "rearDoorFollower"
    | "rearDoorway"
    | "rearThreshold"
    | "rearGrabRail"
    | "aisle"
    | "seat";
}

/*
 * Archetype construction with the bus's contact ids and seating fit.
 */
type BusBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeTransitBus.Affordance,
  AutoMovieArchetypeTransitBus.Dimension
>;

/*
 * A curbside bay binds its geometry to both moving and fixed affordances.
 */
type DoorBay = Readonly<DoorBay.IValue>;

/** Named shapes of `DoorBay`. */
namespace DoorBay {
  export interface IValue {
    z: number;
    leader: "frontDoor" | "rearDoor";
    follower: "frontDoorFollower" | "rearDoorFollower";
    aperture: "frontDoorway" | "rearDoorway";
    threshold: "frontThreshold" | "rearThreshold";
    rail: "frontGrabRail" | "rearGrabRail";
    railDirection: -1 | 1;
  }
}

/*
 * Extends the deck to both side walls where no tyre crosses floor height.
 */
function addDeck(
  builder: BusBuilder,
  start: number,
  end: number,
  id: string,
): void {
  for (const side of [-1, 1] as const)
    builder.box(
      "deck-edge-" + id + "-" + side,
      AutoMovieEngineVector3.create(WELL_WIDTH, DECK_DEPTH, end - start),
      AutoMovieEngineVector3.create(
        side * (HALF_WIDTH - WELL_WIDTH / 2),
        FLOOR - DECK_DEPTH / 2,
        (start + end) / 2,
      ),
      DARK,
    );
}

/*
 * Closes the two inboard edges of each wheel arch above the deck.
 */
function addWheelHousing(
  builder: BusBuilder,
  side: -1 | 1,
  z: number,
  id: string,
): void {
  const inset: number = HALF_WIDTH - WELL_WIDTH;
  const span: number = WELL_WIDTH - WALL;
  const y: number = (FLOOR + ARCH_TOP) / 2;
  const height: number = ARCH_TOP - FLOOR;
  const sheet: number = 0.04;
  const x: number = side * (inset + span / 2);
  builder.box(
    id + "-cover",
    AutoMovieEngineVector3.create(span, sheet, 2 * ARCH_HALF),
    AutoMovieEngineVector3.create(x, ARCH_TOP - sheet / 2, z),
    DARK,
  );
  builder.box(
    id + "-inner",
    AutoMovieEngineVector3.create(sheet, height - sheet, 2 * ARCH_HALF),
    AutoMovieEngineVector3.create(side * (inset + sheet / 2), y - sheet / 2, z),
    DARK,
  );
  for (const end of [-1, 1] as const)
    builder.box(
      id + "-end-" + end,
      AutoMovieEngineVector3.create(span - sheet, height - sheet, sheet),
      AutoMovieEngineVector3.create(
        x + (side * sheet) / 2,
        y - sheet / 2,
        z + end * (ARCH_HALF - sheet / 2),
      ),
      DARK,
    );
}

/*
 * Adds the coupled pair, its geometric clear opening and passenger contacts.
 */
function addDoor(builder: BusBuilder, bay: DoorBay): void {
  const x: number = -HALF_WIDTH + WALL + 0.035;
  const paneHeight: number = DOOR_HEIGHT - 1.1;
  for (const dir of [-1, 1] as const) {
    const slider: DoorBay["leader" | "follower"] =
      dir === 1 ? bay.leader : bay.follower;
    const z: number = bay.z + (dir * LEAF) / 2;
    const panel: string = slider + "-panel";
    const pane: string = slider + "-window";
    const cap: string = slider + "-cap";
    builder.box(
      panel,
      AutoMovieEngineVector3.create(0.035, 0.98, LEAF),
      AutoMovieEngineVector3.create(x, FLOOR + 0.49, z),
      BODY,
    );
    builder.box(
      pane,
      AutoMovieEngineVector3.create(0.035, paneHeight, LEAF),
      AutoMovieEngineVector3.create(x, FLOOR + 0.98 + paneHeight / 2, z),
      GLASS,
    );
    builder.box(
      cap,
      AutoMovieEngineVector3.create(0.035, 0.12, LEAF),
      AutoMovieEngineVector3.create(x, FLOOR + DOOR_HEIGHT - 0.06, z),
      BODY,
    );
    builder.affordance({
      id: slider,
      kind: "slider",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(x, FLOOR, z),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, dir),
      ),
      extent: null,
      travel: LEAF,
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
      AutoMovieEngineVector3.create(-HALF_WIDTH, FLOOR, bay.z),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    width: 2 * LEAF,
    height: DOOR_HEIGHT,
  });
  builder.affordance({
    id: bay.threshold,
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(-HALF_WIDTH + threshold / 2, FLOOR, bay.z),
    ),
    extent: null,
    width: threshold,
    depth: 2 * LEAF,
  });

  // Place the stanchion beyond the doorway's projection into the vestibule.
  const railX: number = -0.63;
  const railZ: number = bay.z + bay.railDirection * (LEAF + 0.18);
  const diameter: number = 1.375 * AutoMovieArchetypeUnits.INCH;
  builder.rod(
    bay.rail + "-pole",
    diameter / 2,
    AutoMovieEngineVector3.create(railX, FLOOR, railZ),
    AutoMovieEngineVector3.create(railX, CEILING, railZ),
    RAIL,
  );
  builder.affordance({
    id: bay.rail,
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(railX, (CEILING + FLOOR) / 2, railZ),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: diameter,
    length: CEILING - FLOOR,
  });
}

/*
 * Builds a bounded side-wall run; only the sill needs wheel cutouts.
 */
function addWall(
  builder: BusBuilder,
  side: -1 | 1,
  start: number,
  end: number,
  id: string,
): void {
  const skin: number = side * (HALF_WIDTH - WALL / 2);
  const sill: number = FLOOR + 0.93;
  const glassTop: number = FLOOR + DOOR_HEIGHT;
  const panels: number = Math.ceil((end - start) / 1.45);
  const pitch: number = (end - start) / panels;
  for (let i: number = 0; i < panels; ++i) {
    const z: number = start + i * pitch;
    builder.box(
      id + "-post-" + i,
      AutoMovieEngineVector3.create(WALL, glassTop - sill, 0.07),
      AutoMovieEngineVector3.create(skin, (sill + glassTop) / 2, z + 0.035),
      BODY,
    );
    builder.box(
      id + "-window-" + i,
      AutoMovieEngineVector3.create(WALL, glassTop - sill, pitch - 0.07),
      AutoMovieEngineVector3.create(
        skin,
        (sill + glassTop) / 2,
        z + (pitch + 0.07) / 2,
      ),
      GLASS,
    );
  }
  if (side === 1)
    builder.box(
      id + "-header",
      AutoMovieEngineVector3.create(WALL, CEILING - glassTop, end - start),
      AutoMovieEngineVector3.create(
        skin,
        (CEILING + glassTop) / 2,
        (end + start) / 2,
      ),
      BODY,
    );

  let cursor: number = start;
  for (const axle of ["rear", "front"] as const) {
    const left: number = Math.max(start, AXLES[axle] - ARCH_HALF);
    const right: number = Math.min(end, AXLES[axle] + ARCH_HALF);
    if (left >= right) continue;
    if (cursor < left)
      builder.box(
        id + "-sill-before-" + axle,
        AutoMovieEngineVector3.create(WALL, sill - SKIRT, left - cursor),
        AutoMovieEngineVector3.create(
          skin,
          (sill + SKIRT) / 2,
          (cursor + left) / 2,
        ),
        BODY,
      );
    builder.box(
      id + "-arch-" + axle,
      AutoMovieEngineVector3.create(WALL, sill - ARCH_TOP, right - left),
      AutoMovieEngineVector3.create(
        skin,
        (sill + ARCH_TOP) / 2,
        (left + right) / 2,
      ),
      BODY,
    );
    cursor = right;
  }
  if (cursor < end)
    builder.box(
      id + "-sill-end",
      AutoMovieEngineVector3.create(WALL, sill - SKIRT, end - cursor),
      AutoMovieEngineVector3.create(
        skin,
        (sill + SKIRT) / 2,
        (cursor + end) / 2,
      ),
      BODY,
    );
}
/*
 * Half the 102-inch body width.
 */
const HALF_WIDTH: number = 51 * AutoMovieArchetypeUnits.INCH;
/*
 * End station of the 40 ft 2 in body.
 */
const END: number = 241 * AutoMovieArchetypeUnits.INCH;
/*
 * Additional length at each end of the 41 ft bumper envelope.
 */
const BUMPER: number = 5 * AutoMovieArchetypeUnits.INCH;
/*
 * Height of the passenger deck and thresholds above the road.
 */
const FLOOR: number = 14 * AutoMovieArchetypeUnits.INCH;
/*
 * Depth of the deck panels below the common walking surface.
 */
const DECK_DEPTH: number = 0.16;
/*
 * Mid-coach ceiling height, with a scenic level ceiling.
 */
const CEILING: number = FLOOR + 95 * AutoMovieArchetypeUnits.INCH;
/*
 * Height over the diesel model's air conditioner.
 */
const ROOF: number = 126 * AutoMovieArchetypeUnits.INCH;
/*
 * Clear aisle width across the offered seat models, using the brochure's metric
 * figures.
 */
const AISLE_BAND: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.559,
  0.61,
  "New Flyer Xcelsior brochure, p. 3, 40-foot Aisle Width (varies with seat model): https://www.newflyer.com/site-content/uploads/2025/12/New-Flyer-Xcelsior-Brochure.pdf",
);
/*
 * Side-wall thickness, leaving space behind it for door leaves.
 */
const WALL: number = 0.075;
/*
 * Elevation of the lower body skirt.
 */
const SKIRT: number = 0.18;
/*
 * Half the nominal 0.90 m doorway span.
 */
const LEAF: number = 0.45;
/*
 * Scenic clearance above both thresholds.
 */
const DOOR_HEIGHT: number = 2.06;
/*
 * Tyre width in the 305/70R22.5 nominal size.
 */
const TYRE_WIDTH: number = 0.305;
/*
 * Lateral depth of the floor cutout around each exterior tyre.
 */
const WELL_WIDTH: number = TYRE_WIDTH + 0.2;
/*
 * Nominal unloaded tyre radius, from rim diameter and sidewall height.
 */
const RADIUS: number = 11.25 * AutoMovieArchetypeUnits.INCH + TYRE_WIDTH * 0.7;
/*
 * Clearance envelope around a tyre in the side fascia.
 */
const ARCH_HALF: number = RADIUS + 0.055;
/*
 * Upper edge of wheel cutouts and housings.
 */
const ARCH_TOP: number = 2 * RADIUS + 0.055;
/*
 * Axle stations on the 283.75-inch wheelbase.
 */
const AXLES: Readonly<IAxles> = {
  front: 3.5,
  rear: 3.5 - 283.75 * AutoMovieArchetypeUnits.INCH,
};
/*
 * Front boarding bay ahead of the front axle.
 */
const ENTRY: DoorBay = {
  z: 5.05,
  leader: "frontDoor",
  follower: "frontDoorFollower",
  aperture: "frontDoorway",
  threshold: "frontThreshold",
  rail: "frontGrabRail",
  railDirection: -1,
};
/*
 * Rear exit bay between the two axles.
 */
const EXIT: DoorBay = {
  z: -1.35,
  leader: "rearDoor",
  follower: "rearDoorFollower",
  aperture: "rearDoorway",
  threshold: "rearThreshold",
  rail: "rearGrabRail",
  railDirection: 1,
};
/*
 * Painted bus body without operator graphics.
 */
const BODY: AutoMovieArchetypeBuilder.IOptions = { color: "#bfcccf" };
/*
 * Tinted window marker.
 */
const GLASS: AutoMovieArchetypeBuilder.IOptions = {
  color: "#48616d",
  density: 0.4,
};
/*
 * Floor, tyres and wheel surfaces.
 */
const DARK: AutoMovieArchetypeBuilder.IOptions = { color: "#2d343a" };
/*
 * Yellow supports visible against the passenger interior.
 */
const RAIL: AutoMovieArchetypeBuilder.IOptions = { color: "#e5b229" };
/*
 * Headlamp lens marker.
 */
const HEADLAMP: AutoMovieArchetypeBuilder.IOptions = { color: "#e4e4df" };
/*
 * Rear lamp lens marker.
 */
const TAILLAMP: AutoMovieArchetypeBuilder.IOptions = { color: "#a53f39" };

interface IAxles {
  front: number;
  rear: number;
}
