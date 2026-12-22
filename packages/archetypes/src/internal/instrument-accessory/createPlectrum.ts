import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { scaled } from "../authored-measures/scaled";
import { INSTRUMENT_ACCESSORY_OPTIONS } from "./INSTRUMENT_ACCESSORY_OPTIONS";
import { INSTRUMENT_ACCESSORY_UNITS } from "./INSTRUMENT_ACCESSORY_UNITS";

type Dimension = AutoMovieArchetypeInstrumentAccessory.Dimension;

/**
 * Half of the rounded triangle's outline from the tip to the butt: shares of the
 * width out from the middle, and of the length from the middle toward the tip.
 */
const EDGE: readonly Readonly<{ out: number; up: number }>[] = [
  { out: 0.05, up: 0.5 },
  { out: 0.16, up: 0.42 },
  { out: 0.4, up: 0 },
  { out: 0.5, up: -0.25 },
  { out: 0.44, up: -0.41 },
  { out: 0.25, up: -0.5 },
];

/** A rounded triangle lying flat with its tip toward `+Z`. */
export function createPlectrum(
  params: AutoMovieArchetypeInstrumentAccessory.IPlectrumParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInstrumentAccessory.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const corner = (side: 1 | -1) =>
    ({ out, up }: (typeof EDGE)[number]) => ({
      x: scaled<Dimension>(side * out, width),
      y: scaled<Dimension>(up, length),
    });
  const middle = scaled<Dimension>(0.5, thickness);
  return {
    type: "model",
    location,
    id: id ?? "plectrum",
    name: "plectrum",
    draw: {
      family: "instrumentAccessory",
      units: INSTRUMENT_ACCESSORY_UNITS,
      seed,
      fixed,
      choices: {
        kind: { value: "plectrum", options: INSTRUMENT_ACCESSORY_OPTIONS },
      },
    },
    parts: [
      {
        id: "plate",
        shape: {
          type: "extrusion",
          outer: [
            ...EDGE.map(corner(1)),
            ...[...EDGE].reverse().map(corner(-1)),
          ],
          depth: thickness,
        },
        color: "#7a1f2b",
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        // Laid flat, its own +Z points down.
        child: { part: "plate", align: { z: "max" } },
      },
    ],
    sites: [
      {
        id: "pick",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: middle, z: scaled<Dimension>(-0.25, length) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "lateral",
        aperture: thickness,
        length: scaled<Dimension>(0.5, width),
      },
      {
        id: "pickTip",
        kind: "socket",
        at: {
          part: null,
          offset: { y: middle, z: scaled<Dimension>(0.5, length) },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        radius: middle,
      },
    ],
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "plastic" },
  };
}
