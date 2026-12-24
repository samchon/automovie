import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import type { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { rodPart } from "../device-parts/rodPart";
import { declareDrum } from "../drum-kit/declareDrum";
import { INSTRUMENT_BANDS } from "./INSTRUMENT_BANDS";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import { SIDE_DRUM_BUILD } from "./SIDE_DRUM_BUILD";

type Dimension = AutoMovieArchetypeInstrument.Dimension;

/**
 * A side drum standing on its lower hoop: a hollow shell, a skin and a hoop at
 * either end, the snares across the lower skin and the sling's hook under the
 * upper hoop.
 */
export function createSideDrumArchetype(
  params: AutoMovieArchetypeSideDrum.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSideDrum.Affordance, Dimension> {
  const { shell, skin, hoop, snares } = { ...SIDE_DRUM_BUILD, ...params.build };
  const diameter = quantity<Dimension>("diameter");
  const depth = quantity<Dimension>("depth");
  const foot = scaled<Dimension>(hoop.proud, depth);
  const drum = declareDrum<Dimension>(
    "shell",
    { diameter, depth },
    { x: 0, y: foot, z: 0 },
    false,
    { shell, skin, hoop },
  );
  // The strands lie on the lower skin's outer face.
  const strands = snares === null
    ? []
    : Array.from({ length: snares.count }, (_, index) => {
        const radius = scaled<Dimension>(snares.thick / 2, diameter);
        const y = difference<Dimension>(foot, radius);
        const z = scaled<Dimension>(snares.wide * (index / (snares.count - 1) - 0.5), diameter);
        return rodPart<Dimension>(
          `snare${index + 1}`,
          radius,
          { x: scaled(-snares.long / 2, diameter), y, z },
          { x: scaled(snares.long / 2, diameter), y, z },
          "#d8dbe0",
          false,
        );
      });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "instrument",
    name: "side drum",
    draw: {
      family: "instrument",
      units: INSTRUMENT_BUILD_UNITS,
      seed,
      fixed: params,
      choices: {
        kind: {
          value: "sideDrum",
          options: {
            ...INSTRUMENT_OPTIONS,
            sideDrum: statedOrPublished(INSTRUMENT_BANDS.sideDrum, INSTRUMENT_BUILD_UNITS, params),
          },
        },
      },
    },
    parts: [...drum.parts, ...strands],
    connections: drum.connections,
    relations: strands.length === 0
      ? []
      : [
          { type: "apart", things: strands.map(({ id }) => id), from: strands.map(({ id }) => id) },
          { type: "apart", things: strands.map(({ id }) => id), from: ["shellResonantHoop"] },
        ],
    sites: touching([
      {
        id: "head",
        kind: "surface",
        at: { part: "shellHead", align: { y: "max" } },
        width: diameter,
        depth: diameter,
      },
      {
        id: "sling",
        kind: "hook",
        at: {
          part: null,
          offset: {
            x: scaled(0.5, diameter),
            y: sum(foot, scaled(1 + hoop.proud - hoop.height, depth)),
          },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "wood" },
  };
}
