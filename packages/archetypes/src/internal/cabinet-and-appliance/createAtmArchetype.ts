import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import type { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { declareServiceCabinet } from "./declareServiceCabinet";
import { drawMachine } from "./drawMachine";

type Dimension = AutoMovieArchetypeMachine.Dimension;

/**
 * The shelf, metres: its top 763 mm up, protruding 174 mm from the fascia (NCR
 * SS32 p. 9). Its thickness is an authored shape.
 */
const SHELF = { top: 0.763, out: 0.174, thickness: 0.03 } as const;

/**
 * The No. 5 key on the centre line: its height from the base and depth from the
 * shelf's front (NCR SS32 pp. 14-15), metres.
 */
const KEY = { y: 0.786, depth: 0.089 } as const;

/**
 * The keypad's block on the shelf, the cap of its No. 5 key and the cap's pull,
 * authored, metres. NCR gives none of them.
 */
const KEYPAD = { width: 0.1, cap: 0.014, proud: 0.004, travel: 0.002 } as const;

/**
 * The slots: heights from the base and depths from the shelf's front (NCR SS32
 * pp. 14-15), and straight distances from the No. 5 key on the front elevation
 * (pp. 17-18), metres. `side` is the way along X that NCR's 2, 9 and 1 o'clock
 * lie from the key. `width` and `height` are the slot's authored opening: a
 * card's 86 mm, the length of a note and a receipt's roll, each with room.
 */
const SLOTS = [
  { id: "cardReader", side: 1, fromKey: 0.388, y: 1.039, depth: 0.152, width: 0.09, height: 0.006 },
  { id: "cash", side: -1, fromKey: 0.152, y: 0.822, depth: 0.152, width: 0.17, height: 0.02 },
  { id: "receipt", side: 1, fromKey: 0.472, y: 1.154, depth: 0.17, width: 0.085, height: 0.006 },
] as const;

/** Authored breadth of the bezel round a slot, metres. */
const BEZEL: number = 0.012;

/**
 * The 15 in touchscreen: its height from the base (NCR SS32 pp. 14-15) and the
 * sides of its 381 mm diagonal at 4:3, the shape of a 1024 by 768 panel, metres.
 * NCR gives no aspect. It lies on the cabinet's front, though the real one is
 * recessed 244 mm behind the shelf's front.
 */
const SCREEN = { y: 1.126, width: 0.3048, height: 0.2286 } as const;

/** A rectangle centred on the origin. */
function rectangle(width: number, height: number) {
  const x: number = width / 2;
  const y: number = height / 2;
  return [
    { x: -x, y: -y },
    { x, y: -y },
    { x, y },
    { x: -x, y },
  ];
}

/**
 * A cash machine with a shelf, keypad button, card, cash and receipt sockets and
 * an exposed touchscreen.
 */
export function createAtmArchetype(
  params: AutoMovieArchetypeAtm.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeAtm.Affordance, Dimension> {
  const cabinet = declareServiceCabinet("#b3202a");
  // A place `back` from the shelf's front edge, half the depth and the shelf out.
  const fromEdge = (
    back: number,
  ): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
    operator: "+",
    left: { operator: "*", left: 0.5, right: { dimension: "depth" } },
    right: SHELF.out - back,
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "atm",
    name: "cash machine",
    draw: drawMachine("atm", params, seed),
    parts: [
      cabinet.part,
      {
        id: "shelf",
        shape: {
          type: "box",
          width: { dimension: "width" },
          height: SHELF.thickness,
          depth: SHELF.out,
        },
        color: "#55595f",
      },
      {
        id: "keypad",
        shape: {
          type: "box",
          width: KEYPAD.width,
          height: 2 * (KEY.y - SHELF.top),
          depth: SHELF.out - KEY.depth - KEYPAD.proud,
        },
        color: "#55595f",
      },
      {
        id: "key5-cap",
        shape: {
          type: "box",
          width: KEYPAD.cap,
          height: KEYPAD.cap,
          depth: KEYPAD.proud,
        },
        color: "#c9ccd0",
      },
      // The real fascia steps out to its slots; here each has a bezel from the
      // flat front out to the slot's read depth.
      ...SLOTS.map(
        ({
          id,
          depth,
          width,
          height,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `${id}-bezel`,
          shape: {
            type: "extrusion",
            outer: rectangle(width + 2 * BEZEL, height + 2 * BEZEL),
            holes: [rectangle(width, height)],
            depth: SHELF.out - depth,
          },
          color: "#2c2f33",
        }),
      ),
    ],
    connections: [
      cabinet.connection,
      {
        parent: {
          part: "cabinet",
          align: { y: "min", z: "max" },
          offset: { y: SHELF.top },
        },
        child: { part: "shelf", align: { y: "max", z: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { y: KEY.y, z: fromEdge(KEY.depth) },
        },
        child: { part: "key5-cap", align: { z: "max" } },
      },
      {
        parent: { part: "key5-cap", align: { z: "min" } },
        child: { part: "keypad", align: { z: "max" } },
      },
      ...SLOTS.map(
        ({
          id,
          side,
          fromKey,
          y,
          depth,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        > => ({
          parent: {
            part: null,
            cast: {
              from: { part: null, offset: { y, z: fromEdge(depth) } },
              toward: { x: side, y: 0, z: 0 },
              // The key, moved to the slot's depth, as the elevation shows it.
              stop: {
                distance: fromKey,
                from: { part: null, offset: { y: KEY.y, z: fromEdge(depth) } },
              },
            },
          },
          child: { part: `${id}-bezel`, align: { z: "max" } },
        }),
      ),
    ],
    joints: [
      {
        id: "key5",
        kind: "button",
        at: {
          part: "key5-cap",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: KEYPAD.travel,
        carries: ["key5-cap"],
        rides: null,
      },
    ],
    sites: [
      ...cabinet.sites,
      ...SLOTS.map(
        ({
          id,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeAtm.Affordance>,
          Dimension
        > => ({
          id,
          kind: "socket",
          at: {
            part: `${id}-bezel`,
            align: { z: "max" },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        }),
      ),
      {
        id: "screen",
        kind: "surface",
        at: {
          part: "cabinet",
          align: { y: "min", z: "max" },
          offset: { y: SCREEN.y },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: SCREEN.width,
        depth: SCREEN.height,
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
