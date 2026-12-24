import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { INSTRUMENT_ACCESSORY_OPTIONS } from "./INSTRUMENT_ACCESSORY_OPTIONS";
import { INSTRUMENT_ACCESSORY_UNITS } from "./INSTRUMENT_ACCESSORY_UNITS";

type Dimension = AutoMovieArchetypeInstrumentAccessory.Dimension;

/** Straight edges of the neck loop. */
const SEGMENTS: number = 32;

/** Mouth of a hook whose author states none, degrees of its circle; authored. */
const MOUTH: number = 90;

/**
 * A neck loop with a cord down to an open hook, hanging in the XY plane.
 *
 * @todo The cord is stiff. The engine has no closed cord that lies round a neck
 *   and draws straight under a load; one replaces the loop and the lead.
 */
export function createSaxophoneStrap(
  params: AutoMovieArchetypeInstrumentAccessory.ISaxophoneStrapParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInstrumentAccessory.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, hookMouth = MOUTH, ...fixed } = params;
  const cord = scaled<Dimension>(0.5, { dimension: "cordDiameter" });
  const down = scaled<Dimension>(0.5, { dimension: "neckDrop" });
  const hook = { dimension: "hookRadius" } as const;
  // The cord's middle lines of the loop's lowest point and of the hook's top.
  const low = { part: "loop", offset: { y: scaled<Dimension>(-1, down) } } as const;
  const end = {
    part: "loop",
    offset: {
      y: scaled<Dimension>(-1, sum<Dimension>(down, { dimension: "lead" })),
    },
  } as const;
  return {
    type: "model",
    location,
    id: id ?? "saxophoneStrap",
    name: "saxophone strap",
    draw: {
      family: "instrumentAccessory",
      units: INSTRUMENT_ACCESSORY_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "saxophoneStrap",
          options: INSTRUMENT_ACCESSORY_OPTIONS,
        },
      },
    },
    parts: [
      {
        id: "loop",
        shape: {
          type: "path",
          points: [
            {
              center: { x: 0, y: 0 },
              radii: {
                x: scaled<Dimension>(0.5, { dimension: "neckWidth" }),
                y: down,
              },
              from: 0,
              to: 360,
              segments: SEGMENTS,
            },
          ],
          radius: cord,
          closed: true,
          round: true,
        },
        color: "#1d1f22",
        surface: "fabric",
      },
      {
        id: "lead",
        shape: { type: "strut", radius: cord, from: low, to: end },
        color: "#1d1f22",
        surface: "fabric",
      },
      {
        id: "hook",
        shape: {
          type: "torus",
          radius: hook,
          tube: scaled(0.5, cord),
          arc: { from: 0, to: 360 - hookMouth },
          round: true,
        },
        color: "#b9bec4",
        surface: "steel",
      },
    ],
    connections: [
      {
        // The loop's top rests on the nape, at the origin.
        parent: { part: null },
        child: { part: "loop", align: { y: "max" } },
      },
      {
        // The torus lies about its own Y; stood up, its arc starts at the top and
        // leaves the mouth between there and one side.
        parent: {
          ...end,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        child: { part: "hook", offset: { x: hook } },
      },
    ],
    sites: touching([
      {
        id: "neck",
        kind: "hook",
        at: {
          part: "loop",
          align: { y: "max" },
          offset: { y: scaled<Dimension>(-2, cord) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "hook",
        kind: "hook",
        at: { part: "hook", axes: "model", facing: { out: { x: 0, y: 1, z: 0 } } },
        radius: hook,
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
