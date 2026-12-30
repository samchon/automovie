import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { INSTRUMENT_ACCESSORY_BUILD } from "./INSTRUMENT_ACCESSORY_BUILD";
import { INSTRUMENT_ACCESSORY_COLORS } from "./INSTRUMENT_ACCESSORY_COLORS";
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
  const { kind: _kind, location, id, matter, build, colors: own, ...fixed } = params;
  const { hookMouth, hookWire, adjuster } = {
    ...INSTRUMENT_ACCESSORY_BUILD.saxophoneStrap,
    ...build,
  };
  const colors = { ...INSTRUMENT_ACCESSORY_COLORS.saxophoneStrap, ...own };
  const thick = { dimension: "cordDiameter" } as const;
  const cord = scaled<Dimension>(0.5, thick);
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
        color: colors.cord,
        surface: "fabric",
        ...cordOf(matter, ["adjuster"]),
      },
      {
        id: "lead",
        shape: { type: "strut", radius: cord, from: low, to: end },
        color: colors.cord,
        surface: "fabric",
        ...cordOf(matter, ["adjuster"], ["hook"]),
      },
      {
        id: "adjuster",
        shape: {
          type: "box",
          width: scaled(adjuster.width, thick),
          height: scaled(adjuster.height, thick),
          depth: scaled(adjuster.depth, thick),
        },
        color: colors.adjuster,
      },
      {
        id: "hook",
        shape: {
          type: "torus",
          radius: hook,
          tube: scaled(hookWire, cord),
          arc: { from: 0, to: difference<never>(360, hookMouth) },
          round: true,
        },
        color: colors.hook,
        surface: "steel",
      },
    ],
    // The adjuster closes round the loop and the lead, which ends in the hook's wire.
    fits: [
      {
        parts: ["loop", "lead", "adjuster"],
        depth: larger(
          scaled(0.5, thick),
          smaller(
            scaled(adjuster.width, cord),
            smaller(scaled(adjuster.height, cord), scaled(adjuster.depth, cord)),
          ),
        ),
      },
      { parts: ["lead", "hook"], depth: scaled(hookWire, cord) },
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
        at: {
          part: "loop",
          align: { y: "max" },
          offset: { y: scaled<Dimension>(-2, cord) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "hook",
        at: { part: "hook", axes: "model", facing: { out: { x: 0, y: 1, z: 0 } } },
        radius: hook,
      },
      {
        id: "adjuster",
        symmetry: "half",
        at: {
          part: "adjuster",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: scaled(adjuster.depth, thick),
        length: scaled(adjuster.height, thick),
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
