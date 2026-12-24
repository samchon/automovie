import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { INSTRUMENT_ACCESSORY_OPTIONS } from "./INSTRUMENT_ACCESSORY_OPTIONS";
import { INSTRUMENT_ACCESSORY_UNITS } from "./INSTRUMENT_ACCESSORY_UNITS";

/**
 * A flat band arched over the shoulder, its two ends hanging level.
 *
 * @todo The band is stiff. The engine has no strap that bends round a shoulder
 *   and hangs from it by a guitar's two buttons; one replaces the arch, and with
 *   it `span` and `drop`, by its length.
 */
export function createGuitarStrap(
  params: AutoMovieArchetypeInstrumentAccessory.IGuitarStrapParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInstrumentAccessory.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const drop = { dimension: "drop" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const half = scaled<Dimension>(0.5, { dimension: "span" });
  const middle = scaled<Dimension>(0.5, thickness);
  const end = (name: "tailEnd" | "heelEnd", side: "min" | "max") =>
    ({
      id: name,
      kind: "hook",
      at: {
        part: "band",
        align: { x: side, y: "min" },
        offset: {
          x: side === "min" ? middle : scaled<Dimension>(-1, middle),
        },
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
    }) as const;
  return {
    type: "model",
    location,
    id: id ?? "guitarStrap",
    name: "guitar strap",
    draw: {
      family: "instrumentAccessory",
      units: INSTRUMENT_ACCESSORY_UNITS,
      seed,
      fixed,
      choices: {
        kind: { value: "guitarStrap", options: INSTRUMENT_ACCESSORY_OPTIONS },
      },
    },
    parts: [
      {
        id: "band",
        shape: {
          type: "extrusion",
          // Along the band's outer side and back along its inner side.
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: { x: sum(half, thickness), y: sum(drop, thickness) },
              from: 0,
              to: 180,
              segments: SEGMENTS,
            },
            {
              center: { x: 0, y: 0 },
              radii: { x: half, y: drop },
              from: 180,
              to: 0,
              segments: SEGMENTS,
            },
          ],
          depth: width,
        },
        color: "#3b2a20",
        surface: "leather",
      },
    ],
    sites: touching([
      {
        id: "shoulder",
        kind: "surface",
        direction: "normal",
        at: {
          part: "band",
          align: { x: "center", y: "max" },
          offset: { y: scaled<Dimension>(-1, thickness) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width,
      },
      end("tailEnd", "min"),
      end("heelEnd", "max"),
    ]),
    physics: { mass: { dimension: "mass" }, material: "leather" },
  };
}

type Dimension = AutoMovieArchetypeInstrumentAccessory.Dimension;

/** Straight edges of each side of the arch. */
const SEGMENTS: number = 24;
