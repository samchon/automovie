import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeShower } from "../../models/architecture/interior/AutoMovieArchetypeShower";
import { SANITARY_CONSTRUCTION_CHINA as CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { SANITARY_CONSTRUCTION_CHROME as CHROME } from "./SANITARY_CONSTRUCTION_CHROME";
import { drawSanitary } from "./drawSanitary";

/**
 * The valve handle's turn from closed to full hot, degrees.
 *
 * @reference Newport Brass, installation instructions NWP-1-684,
 *   https://www.newportbrass.com/documents/dynamicdocuments/NWP-1-684.pdf: the
 *   cartridge stem's turn of about 150 degrees.
 */
const TURN: number = 150;

/**
 * How far the seat stops short of the entry, metres.
 *
 * @reference 2010 ADA Standards 610.3,
 *   https://www.access-board.gov/ada/chapter/ch06/: the seat ends at most 3 in
 *   (75 mm) from the compartment entry.
 */
const SHORT: number = 0.075;

/**
 * A front-entry transfer shower with a threshold, floor, wall seat and opposite
 * valve.
 */
export function createShowerArchetype(
  params: AutoMovieArchetypeShower.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShower.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const interior = { dimension: "interior" } as const;
  const wallHeight = { dimension: "wallHeight" } as const;
  const threshold = { dimension: "threshold" } as const;
  const seat = { dimension: "seat" } as const;
  const seatDepth = { dimension: "seatDepth" } as const;
  const control = { dimension: "control" } as const;
  const mass = { dimension: "mass" } as const;
  const { wall, seatThickness, valveRadius, valveProjection } = params;
  const across = (factor: number, constant: number = 0) => ({
    operator: "+", left: { operator: "*", left: factor, right: interior }, right: constant,
  }) as const;
  const outer = across(1, 2 * wall);
  const rise = { operator: "-", left: wallHeight, right: threshold } as const;
  const run = across(1, -SHORT);
  const side = across(-0.5);
  const knob = across(0.5, wall - SHORT / 2);
  const controlY = { operator: "+", left: threshold, right: control } as const;
  const seatY = { operator: "+", left: threshold, right: seat } as const;
  return {
    type: "model",
    id: params.id ?? "shower",
    location: params.location,
    name: "transfer shower",
    draw: drawSanitary("shower", params, seed),
    parts: [
      {
        id: "tray",
        shape: {
          type: "box",
          width: outer,
          height: threshold,
          depth: across(1, wall),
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
          radius: valveRadius,
          from: { part: null, offset: { x: side, y: controlY, z: knob } },
          to: {
            part: null,
            offset: { x: across(-0.5, valveProjection), y: controlY, z: knob },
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
        parent: { part: null, offset: { x: across(0.5), y: seatY, z: wall } },
        child: { part: "seat", align: { x: "max", y: "max", z: "min" } },
      },
    ],
    joints: [
      {
        id: "control",
        kind: "knob",
        at: {
          part: null,
          offset: { x: side, y: controlY, z: knob },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["valve"],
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
          offset: { z: side },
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
