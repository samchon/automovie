import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { INSTRUMENT_ACCESSORY_COLORS } from "./INSTRUMENT_ACCESSORY_COLORS";
import { INSTRUMENT_ACCESSORY_OPTIONS } from "./INSTRUMENT_ACCESSORY_OPTIONS";
import { INSTRUMENT_ACCESSORY_UNITS } from "./INSTRUMENT_ACCESSORY_UNITS";

/**
 * A flat band arched over the shoulder, its two ends hanging level.
 *
 * `span` and `drop` set its arch to the shoulder. With its `matter` the band is limp
 * between its two ends. Without, it is stiff.
 */
export function createGuitarStrap(
  params: AutoMovieArchetypeInstrumentAccessory.IGuitarStrapParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInstrumentAccessory.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, matter, colors: own, ...fixed } = params;
  const colors = { ...INSTRUMENT_ACCESSORY_COLORS.guitarStrap, ...own };
  const drop = { dimension: "drop" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const half = scaled<Dimension>(0.5, { dimension: "span" });
  const middle = scaled<Dimension>(0.5, thickness);
  const end = (name: "tailEnd" | "heelEnd", side: 1 | -1) =>
    ({
      id: name,
      at: {
        part: "band",
        offset: { x: scaled<Dimension>(side, sum(half, middle)) },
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
          type: "path",
          section: { width, thickness, across: { x: 0, y: 0, z: 1 } },
          points: [
            {
              center: { x: 0, y: 0 },
              radii: { x: sum(half, middle), y: sum(drop, middle) },
              from: 0,
              to: 180,
            },
          ],
        },
        color: colors.band,
        surface: "leather",
        ...cordOf(matter, ["tailEnd", "heelEnd"]),
      },
    ],
    sites: touching([
      {
        id: "shoulder",
        at: {
          part: "band",
          offset: { y: drop },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width,
      },
      end("tailEnd", -1),
      end("heelEnd", 1),
    ]),
    rig: { symmetries: sidesAlike([["tailEnd", "heelEnd"]]) },
    physics: { mass: { dimension: "mass" }, material: "leather" },
  };
}

type Dimension = AutoMovieArchetypeInstrumentAccessory.Dimension;
