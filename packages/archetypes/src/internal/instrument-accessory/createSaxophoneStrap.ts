import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { INSTRUMENT_ACCESSORY_OPTIONS } from "./INSTRUMENT_ACCESSORY_OPTIONS";
import { INSTRUMENT_ACCESSORY_UNITS } from "./INSTRUMENT_ACCESSORY_UNITS";

/**
 * A neck loop through an adjuster, with a cord from there down to an open hook,
 * hanging in the XY plane.
 *
 * Cord whose matter was measured is limp and fast to the adjuster, so the loop lies
 * round the neck and the hook swings on its lead.
 */
export function createSaxophoneStrap(
  params: AutoMovieArchetypeInstrumentAccessory.ISaxophoneStrapParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInstrumentAccessory.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, hookMouth = MOUTH, matter, ...fixed } = params;
  const cord = scaled<Dimension>(0.5, { dimension: "cordDiameter" });
  const down = scaled<Dimension>(0.5, { dimension: "neckDrop" });
  const hook = { dimension: "hookRadius" } as const;
  // The cord's middle lines of the loop's lowest point and of the hook's top.
  const low = {
    part: "loop",
    offset: { y: scaled<Dimension>(-1, down) },
  } as const;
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
            },
          ],
          radius: cord,
          closed: true,
          round: true,
        },
        color: "#1d1f22",
        surface: "fabric",
        ...cordOf(matter, ["adjuster"]),
      },
      {
        id: "lead",
        shape: { type: "strut", radius: cord, from: low, to: end },
        color: "#1d1f22",
        surface: "fabric",
        ...cordOf(matter, ["adjuster"], ["hook"]),
      },
      {
        id: "adjuster",
        shape: {
          type: "box",
          width: scaled(ADJUSTER.width, cord),
          height: scaled(ADJUSTER.height, cord),
          depth: scaled(ADJUSTER.depth, cord),
        },
        color: "#2b2d31",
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
      { parent: low, child: { part: "adjuster" } },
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
      {
        id: "adjuster",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "adjuster",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: scaled(ADJUSTER.depth, cord),
        length: scaled(ADJUSTER.height, cord),
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}

type Dimension = AutoMovieArchetypeInstrumentAccessory.Dimension;

/** Mouth of a hook whose author states none, degrees of its circle; authored. */
const MOUTH: number = 90;

/** Authored sizes of the adjuster the loop runs through, in radii of the cord. */
const ADJUSTER = { width: 6, height: 5, depth: 3 } as const;
