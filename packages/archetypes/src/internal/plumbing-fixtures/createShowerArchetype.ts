import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShower } from "../../models/architecture/interior/AutoMovieArchetypeShower";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { streamOf } from "../vessel-contents/streamOf";
import { SANITARY_COLORS } from "./SANITARY_COLORS";
import { SHOWER_BUILD } from "./SHOWER_BUILD";
import type { SanitaryDimension } from "./SanitaryDimension";
import { drawSanitary } from "./drawSanitary";

/**
 * A front-entry transfer shower with a threshold, a drained floor, a wall seat,
 * and a valve and a head on the wall opposite.
 */
export function createShowerArchetype(
  params: AutoMovieArchetypeShower.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeShower.Affordance, Dimension> {
  const { stream, build, ...measures } = params;
  const { threads, ring } = { ...SHOWER_BUILD, ...build };
  const colors = { ...SANITARY_COLORS, ...params.colors };
  const interior = quantity<Dimension>("interior");
  const wall = quantity<Dimension>("wall");
  const threshold = quantity<Dimension>("threshold");
  const seatDepth = quantity<Dimension>("seatDepth");
  const outer = sum(interior, scaled(2, wall));
  const rise = difference(quantity<Dimension>("wallHeight"), threshold);
  const run = difference(interior, quantity<Dimension>("seatGap"));
  const side = scaled(-0.5, interior);
  // The seat's middle, out from the back wall's own back.
  const knob = sum(wall, scaled(0.5, run));
  const controlY = sum(threshold, quantity<Dimension>("control"));
  const seatY = sum(threshold, quantity<Dimension>("seat"));
  const armRadius = quantity<Dimension>("armRadius");
  const headThickness = quantity<Dimension>("headThickness");
  const headX = sum(side, quantity<Dimension>("sprayReach"));
  const headY = sum(threshold, quantity<Dimension>("sprayHeight"));
  const armY = sum(sum(headY, headThickness), armRadius);
  // One thread of water from each hole of the ring in the head's face.
  const flowing = { operator: ">", left: threads, right: 0 } as const;
  const water =
    stream === undefined
      ? null
      : streamOf<Dimension>({
          ...stream,
          id: "water",
          flow: { operator: "/", left: stream.flow, right: threads },
          at: {
            part: null,
            offset: { x: scaled(ring, quantity<Dimension>("headRadius")) },
            turn: { x: 180 },
          },
        });
  return {
    type: "model",
    id: params.id ?? "shower",
    location: params.location,
    name: "transfer shower",
    draw: drawSanitary("shower", { valveTurn: TURN, ...measures }, seed),
    relations: [
      { type: "on", things: ["valve", "arm"], of: "wall-right" },
      { type: "on", things: ["drain"], of: "tray" },
      {
        type: "apart",
        things: ["head"],
        from: ["wall-back", "wall-left", "wall-right", "seat"],
      },
      { type: "apart", things: ["seat"], from: ["tray"] },
    ],
    parts: [
      {
        id: "tray",
        shape: {
          type: "box",
          width: outer,
          height: threshold,
          depth: sum(interior, wall),
        },
        color: colors.body,
      },
      {
        id: "wall-back",
        shape: { type: "box", width: outer, height: rise, depth: wall },
        color: colors.body,
      },
      {
        id: "wall-left",
        shape: { type: "box", width: wall, height: rise, depth: interior },
        color: colors.body,
      },
      {
        id: "wall-right",
        shape: { type: "box", width: wall, height: rise, depth: interior },
        color: colors.body,
      },
      {
        id: "seat",
        shape: {
          type: "box",
          width: seatDepth,
          height: quantity<Dimension>("seatThickness"),
          depth: run,
        },
        color: colors.seat,
      },
      {
        id: "valve",
        shape: {
          type: "strut",
          radius: quantity<Dimension>("valveRadius"),
          from: { part: null, offset: { x: side, y: controlY, z: knob } },
          to: {
            part: null,
            offset: {
              x: sum(side, quantity<Dimension>("valveProjection")),
              y: controlY,
              z: knob,
            },
          },
        },
        color: colors.fittings,
      },
      {
        id: "arm",
        shape: {
          type: "strut",
          radius: armRadius,
          from: { part: null, offset: { x: side, y: armY, z: knob } },
          to: { part: null, offset: { x: headX, y: armY, z: knob } },
        },
        color: colors.fittings,
      },
      {
        id: "head",
        shape: {
          type: "cylinder",
          radius: quantity<Dimension>("headRadius"),
          height: headThickness,
        },
        color: colors.fittings,
      },
      {
        id: "drain",
        shape: {
          type: "cylinder",
          radius: quantity<Dimension>("drainRadius"),
          height: quantity<Dimension>("drainRise"),
        },
        color: colors.fittings,
      },
      ...(water?.parts ?? []),
    ],
    connections: [
      {
        parent: { part: null, offset: { x: headX, y: headY, z: knob } },
        child: { part: "head", align: { y: "min" } },
      },
      {
        parent: {
          part: "tray",
          align: { y: "max", z: "max" },
          offset: { z: side },
        },
        child: { part: "drain", align: { y: "min" } },
      },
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
        parent: {
          part: null,
          offset: { x: scaled(0.5, interior), y: seatY, z: wall },
        },
        child: { part: "seat", align: { x: "max", y: "max", z: "min" } },
      },
      ...(water?.connections ?? []),
    ],
    ...(water && {
      repeats: [{
        parts: ["water"],
        at: { part: "head", align: { y: "min" as const } },
        course: { type: "circle" as const },
        count: threads,
      }],
      outputs: water.outputs.map((output) => ({ ...output, enabled: flowing })),
      rig: { enabled: flowing, channels: water.channels },
    }),
    joints: [
      {
        id: "control",
        kind: "hinge",
        label: "knob",
        at: {
          part: null,
          offset: { x: side, y: controlY, z: knob },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["valve"],
        travel: quantity<Dimension>("valveTurn"),
      },
    ],
    sites: touching([
      {
        id: "top",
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
        at: { part: "tray", align: { y: "max", z: "max" } },
        length: interior,
      },
      {
        id: "entry",
        at: {
          part: "tray",
          align: { y: "max", z: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        width: interior,
        height: rise,
      },
      sitting({
        id: "seat",
        at: {
          part: "seat",
          align: { x: "min", y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: run,
        depth: seatDepth,
      }),
      {
        id: "spray",
        at: {
          part: "head",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

type Dimension = SanitaryDimension;

/**
 * The valve handle's turn from closed to full hot, degrees.
 *
 * @reference [Newport Brass, installation instructions NWP-1-684](https://www.newportbrass.com/documents/dynamicdocuments/NWP-1-684.pdf):
 *   the cartridge stem's turn of about 150 degrees.
 */
const TURN: number = 150;
