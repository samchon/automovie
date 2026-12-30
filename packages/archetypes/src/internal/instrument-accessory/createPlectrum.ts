import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { INSTRUMENT_ACCESSORY_BUILD } from "./INSTRUMENT_ACCESSORY_BUILD";
import { INSTRUMENT_ACCESSORY_COLORS } from "./INSTRUMENT_ACCESSORY_COLORS";
import { INSTRUMENT_ACCESSORY_OPTIONS } from "./INSTRUMENT_ACCESSORY_OPTIONS";
import { INSTRUMENT_ACCESSORY_UNITS } from "./INSTRUMENT_ACCESSORY_UNITS";

/** A thin plate lying flat with its tip toward `+Z`, a rounded triangle by default. */
export function createPlectrum(
  params: AutoMovieArchetypeInstrumentAccessory.IPlectrumParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInstrumentAccessory.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, build, colors: own, ...fixed } = params;
  const { outline, pick } = {
    ...INSTRUMENT_ACCESSORY_BUILD.plectrum,
    ...build,
  };
  const colors = { ...INSTRUMENT_ACCESSORY_COLORS.plectrum, ...own };
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const corner = (side: 1 | -1) =>
    ({ out, up }: AutoMovieArchetypeInstrumentAccessory.IEdgePoint) => ({
      x: scaled<Dimension>(scaled<never>(side, out), width),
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
            ...outline.map(corner(1)),
            ...[...outline].reverse().map(corner(-1)),
          ],
          depth: thickness,
        },
        color: colors.plate,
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
    sites: touching([
      {
        id: "pick",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: middle, z: scaled<Dimension>(pick.up, length) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: thickness,
        length: scaled<Dimension>(pick.wide, width),
      },
      {
        id: "pickTip",
        at: {
          part: null,
          offset: { y: middle, z: scaled<Dimension>(0.5, length) },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        radius: middle,
      },
    ]),
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "plastic" },
  };
}

type Dimension = AutoMovieArchetypeInstrumentAccessory.Dimension;
