import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeShower } from "../../architecture/interior/AutoMovieArchetypeShower";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { SANITARY_CONSTRUCTION_CHINA as CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { SANITARY_CONSTRUCTION_CHROME as CHROME } from "./SANITARY_CONSTRUCTION_CHROME";
import { SANITARY_CONSTRUCTION_ESTIMATES as ESTIMATES } from "./SANITARY_CONSTRUCTION_ESTIMATES";
import { drawSanitary } from "./drawSanitary";

/**
 * The valve handle's turn from closed to full hot, degrees: the pressure-balance
 * cartridge stem "will rotate approx. 150 degrees counterclockwise from CLOSED
 * to full HOT position" (Newport Brass installation instructions NWP-1-684,
 * https://www.newportbrass.com/documents/dynamicdocuments/NWP-1-684.pdf).
 */
const TURN: number = 150;

/** How far the seat stops short of the entry, metres: ADA 610.3's 3 in. */
const SHORT: number = 0.075;

/** The valve handle's radius, which is also how far it stands out, metres. */
const VALVE: number = 0.03;

/**
 * A front-entry transfer shower with a threshold, floor, wall seat and opposite
 * valve.
 */
export function createShowerArchetype(
  params: AutoMovieArchetypeShower.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeShower.Affordance,
  AutoMovieArchetypeShower.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawSanitary("shower", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareShower(dimensions.value, params.id));
}

/**
 * A tray the threshold's height under three walls, the folding seat on the `+X`
 * wall from the back wall to just short of the entry, and the valve on the `-X`
 * wall across from the seat's middle.
 */
function declareShower(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSanitary.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShower.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const { interior, wallHeight, threshold, seat, seatDepth, control, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeSanitary.Dimension, number>
    >;
  const { wall, seatThickness } = ESTIMATES;
  const outer: number = interior + 2 * wall;
  const rise: number = wallHeight - threshold;
  const run: number = interior - SHORT;
  return {
    id,
    name: "transfer shower",
    dimensions,
    parts: [
      {
        id: "tray",
        shape: {
          type: "box",
          width: outer,
          height: threshold,
          depth: interior + wall,
        },
        color: CHINA,
      },
      {
        id: "wall-back",
        shape: { type: "box", width: outer, height: rise, depth: wall },
        color: CHINA,
      },
      {
        id: "wall-left",
        shape: { type: "box", width: wall, height: rise, depth: interior },
        color: CHINA,
      },
      {
        id: "wall-right",
        shape: { type: "box", width: wall, height: rise, depth: interior },
        color: CHINA,
      },
      {
        id: "seat",
        shape: {
          type: "box",
          width: seatDepth,
          height: seatThickness,
          depth: run,
        },
        color: "#d8d4cc",
      },
      {
        id: "valve",
        shape: {
          type: "strut",
          radius: VALVE,
          from: {
            part: null,
            offset: { x: -interior / 2, y: control, z: wall + run / 2 },
          },
          to: {
            part: null,
            offset: { x: -interior / 2 + VALVE, y: control, z: wall + run / 2 },
          },
        },
        color: CHROME,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "tray", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "tray", align: { y: "max", z: "min" } },
        child: { part: "wall-back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "wall-back", align: { x: "max", z: "max" } },
        child: { part: "wall-left", align: { x: "max", z: "min" } },
      },
      {
        parent: { part: "wall-back", align: { x: "min", z: "max" } },
        child: { part: "wall-right", align: { x: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { x: interior / 2, y: seat, z: wall } },
        child: { part: "seat", align: { x: "max", y: "max", z: "min" } },
      },
    ],
    joints: [
      {
        id: "control",
        kind: "knob",
        at: {
          part: null,
          offset: { x: -interior / 2, y: control, z: wall + run / 2 },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: [],
        grip: "power",
        travel: TURN,
      },
    ],
    sites: [
      {
        id: "tray",
        kind: "surface",
        at: {
          part: "tray",
          align: { y: "max", z: "max" },
          offset: { z: -interior / 2 },
        },
        width: interior,
        depth: interior,
      },
      {
        id: "threshold",
        kind: "ledge",
        at: { part: "tray", align: { y: "max", z: "max" } },
        length: interior,
      },
      {
        id: "entry",
        kind: "aperture",
        at: {
          part: "tray",
          align: { y: "max", z: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        width: interior,
        height: rise,
      },
      {
        id: "seat",
        kind: "seat",
        at: {
          part: "seat",
          align: { x: "min", y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: run,
        depth: seatDepth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
