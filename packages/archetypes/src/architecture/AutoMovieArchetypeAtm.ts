import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMachine } from "./AutoMovieArchetypeMachine";
import * as ServiceCabinet from "../internal/cabinet-and-appliance/ServiceCabinet";

/** Public operations for Auto Movie Archetype Atm. */
export namespace AutoMovieArchetypeAtm {
  /**
   * A cash machine with a shelf, keypad button, card, cash and receipt sockets
   * and an exposed touchscreen.
   *
   * The shelf and fascia controls retain their measured NCR installation
   * locations. The cabinet rests on the floor at the origin and faces +Z. The
   * touchscreen keeps its read height and lies on the cabinet's front face,
   * read with model `+Y` up: the real screen sits recessed behind the fascia,
   * and the coarse cabinet box has no recess, so the recess is dropped.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeAtm.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeAtm.Affordance,
    AutoMovieArchetypeAtm.Dimension
  > {
    const cabinet: ServiceCabinet.ICabinet<AutoMovieArchetypeAtm.Affordance> =
      ServiceCabinet.begin("atm", "cash machine", "#b3202a", params, seed);
    fascia(cabinet.builder, cabinet.width, cabinet.depth);
    ServiceCabinet.faces(cabinet);
    return cabinet.builder.build(cabinet.mass);
  }

  /**
   * The affordance ids. The fascia faces `+Z`, and every contact's `+Y` points
   * out of the face it lies on:
   *
   * - `front`: the cabinet's front face at its middle, a surface the cabinet's
   *   `width` across and its `height` tall, where a person leans or pushes.
   * - `side`: the `+X` side face at its middle, on the right of someone facing
   *   the fascia, a surface the cabinet's `depth` across and its `height`
   *   tall.
   * - `key5`: the keypad's No. 5 key on the fascia's centre line, 786 mm above
   *   the floor, a button a finger presses along `-Z`.
   * - `cardReader`: the card slot 1039 mm up, to the `+X` side of the keypad, a
   *   socket a hand inserts a card into.
   * - `cash`: the cash slot 822 mm up, to the `-X` side of the keypad, a socket a
   *   hand takes notes from.
   * - `receipt`: the receipt slot 1154 mm up, to the `+X` side, a socket a hand
   *   takes the receipt from.
   * - `screen`: the 15 in touchscreen's centre on the cabinet's front face on the
   *   keypad's centre line, 1126 mm up, a surface 305 mm wide and 229 mm tall
   *   that a finger touches.
   *
   * The key and slots stand at NCR's installation heights and depths from the
   * shelf's front edge, the shelf's top 763 mm up.
   */
  export type Affordance =
    | "cardReader"
    | "cash"
    | "front"
    | "key5"
    | "receipt"
    | "screen"
    | "side";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}

/*
 * The shape of SHELF.
 */
interface IShelf {
  /*
   * The `height` entry.
   */
  height: number;

  /*
   * The `out` entry.
   */
  out: number;
}

/*
 * An ATM's shelf, metres: its top 763 mm up, protruding 174 mm from the fascia
 * (NCR SS32 p. 9).
 */
const SHELF: Readonly<IShelf> = {
  height: 763 * AutoMovieArchetypeUnits.MILLIMETRE,
  out: 174 * AutoMovieArchetypeUnits.MILLIMETRE,
};

/*
 * The fascia items NCR's guide places.
 */
type AtmItem = "key5" | "cardReader" | "cash" | "receipt";

/*
 * One fascia item's placement, in millimetres and clock hours.
 */
interface IAtmItem {
  /*
   * Height above the base.
   */
  height: number;

  /*
   * Depth from the shelf's front.
   */
  depth: number;

  /*
   * Distance from the No. 5 key on the front elevation.
   */
  distance: number;

  /*
   * Clock position from the No. 5 key.
   */
  clock: number;
}

/*
 * An ATM's fascia items, from NCR's guide: each one's height from the base and
 * depth from the shelf's front (pp. 14-15), and its distance on the front
 * elevation and clock position from the No. 5 key (pp. 17-18), in millimetres
 * and hours; the key itself is the origin, at no distance.
 */
const ITEMS: Readonly<Record<AtmItem, Readonly<IAtmItem>>> = {
  key5: { height: 786, depth: 89, distance: 0, clock: 0 },
  cardReader: { height: 1039, depth: 152, distance: 388, clock: 2 },
  cash: { height: 822, depth: 152, distance: 152, clock: 9 },
  receipt: { height: 1154, depth: 170, distance: 472, clock: 1 },
};

/*
 * The shape of SCREEN.
 */
interface IScreen {
  /*
   * The `height` entry.
   */
  height: number;

  /*
   * The `depth` entry.
   */
  depth: number;

  /*
   * The `size` entry.
   */
  size: number;
}

/*
 * An ATM's 15 in touchscreen, from NCR's guide: its height from the base and
 * depth from the shelf's front, millimetres (pp. 14-15), on the keypad's centre
 * line as drawn, and its 381 mm diagonal. The depth is the source value of the
 * screen's recess; the model draws the screen on the cabinet's front face
 * instead.
 */
const SCREEN: Readonly<IScreen> = {
  height: 1126,
  depth: 244,
  size: 381,
};

/*
 * The shape of ESTIMATES.
 */
interface IEstimates {
  /*
   * The `shelf` entry.
   */
  shelf: number;

  /*
   * The `aspect` entry.
   */
  aspect: number;
}

/*
 * The construction values no source read gives, each an estimate no act reads
 * and no band declares: `shelf`, an ATM shelf's thickness in metres; `aspect`,
 * the screen's width over its height, 4:3, the shape of a 1024 × 768 panel,
 * since NCR's guide gives the diagonal and no aspect.
 */
const ESTIMATES: Readonly<IEstimates> = { shelf: 0.03, aspect: 4 / 3 };

/*
 * Build an ATM's shelf and its fascia items' contacts: the shelf across the
 * fascia's foot, and each item at its read height and depth, across the fascia
 * from the No. 5 key by the remaining leg of its elevation distance after its
 * height above the key, to the side its clock position names, the key on the
 * centre line. `key5` is the No. 5 key, a button pressed along `-Z`;
 * `cardReader`, `cash` and `receipt` are the slots, sockets whose `+Y` points
 * out of the fascia; `screen` the touchscreen, a surface on the cabinet's front
 * face sized from its diagonal and ESTIMATES' aspect.
 * Parameter builder: The builder to fill.
 * Parameter width: The fascia's width, metres.
 * Parameter depth: The cabinet's depth, metres.
 */
function fascia(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeAtm.Affordance,
    AutoMovieArchetypeMachine.Dimension
  >,
  width: number,
  depth: number,
): void {
  const front: number = depth / 2 + SHELF.out;
  builder.box(
    "shelf",
    AutoMovieEngineVector3.create(width, ESTIMATES.shelf, SHELF.out),
    AutoMovieEngineVector3.create(
      0,
      SHELF.height - ESTIMATES.shelf / 2,
      depth / 2 + SHELF.out / 2,
    ),
    { color: "#55595f" },
  );
  const itemIds: readonly AtmItem[] = ["key5", "cardReader", "cash", "receipt"];
  for (const id of itemIds) {
    const item: Readonly<IAtmItem> = ITEMS[id];
    // The elevation's straight distance is the hypotenuse over the read height difference; the clock position names only the side, 1 to 5 o'clock right (+X) as the fascia is faced and 7 to 11 left.
    const rise: number = item.height - ITEMS.key5.height;
    const side: number =
      item.clock >= 1 && item.clock <= 5
        ? 1
        : item.clock >= 7 && item.clock <= 11
          ? -1
          : 0;
    const at: ReturnType<typeof AutoMovieEngineVector3.create> =
      AutoMovieEngineVector3.create(
        side *
          Math.sqrt(Math.max(0, item.distance ** 2 - rise ** 2)) *
          AutoMovieArchetypeUnits.MILLIMETRE,
        item.height * AutoMovieArchetypeUnits.MILLIMETRE,
        front - item.depth * AutoMovieArchetypeUnits.MILLIMETRE,
      );
    builder.affordance(
      id === "key5"
        ? {
            id,
            kind: "button",
            frame: AutoMovieArchetypeFrame.facing(
              at,
              AutoMovieEngineVector3.create(0, 0, 1),
              AutoMovieEngineVector3.create(1, 0, 0),
            ),
            extent: null,
          }
        : {
            id,
            kind: "socket",
            frame: AutoMovieArchetypeFrame.facing(
              at,
              AutoMovieEngineVector3.create(0, 0, 1),
              AutoMovieEngineVector3.create(1, 0, 0),
            ),
            extent: null,
          },
    );
  }
  // The diagonal splits by the aspect: width = d·a/√(1+a²), height = d/√(1+a²).
  const diagonal: number = Math.hypot(ESTIMATES.aspect, 1);
  builder.affordance({
    id: "screen",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        SCREEN.height * AutoMovieArchetypeUnits.MILLIMETRE,
        depth / 2,
      ),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width:
      ((SCREEN.size * ESTIMATES.aspect) / diagonal) *
      AutoMovieArchetypeUnits.MILLIMETRE,
    depth: (SCREEN.size / diagonal) * AutoMovieArchetypeUnits.MILLIMETRE,
  });
}
