import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { rodPart } from "../device-parts/rodPart";
import { declareDrum } from "../drum-kit/declareDrum";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import type { InstrumentDimension } from "./InstrumentDimension";
import { SIDE_DRUM_BUILD } from "./SIDE_DRUM_BUILD";
import { SIDE_DRUM_COLORS } from "./SIDE_DRUM_COLORS";

/**
 * A side drum standing on its lower hoop: a hollow shell, a skin and a hoop at
 * either end, the rods that draw both hoops together with a lug on the shell for
 * each, the snares across the lower skin and the sling's hook under the upper
 * hoop.
 */
export function createSideDrumArchetype(
  params: AutoMovieArchetypeSideDrum.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSideDrum.Affordance, Dimension> {
  const { shell, skin, hoop, rods, snares } = {
    ...SIDE_DRUM_BUILD,
    ...params.build,
  };
  const colors = { ...SIDE_DRUM_COLORS, ...params.colors };
  const diameter = quantity<Dimension>("diameter");
  const depth = quantity<Dimension>("depth");
  const foot = scaled<Dimension>(hoop.proud, depth);
  const drum = declareDrum<Dimension>(
    "shell",
    { diameter, depth },
    { x: 0, y: foot, z: 0 },
    false,
    { shell, skin, hoop },
    colors,
  );
  // A rod goes through the rims of both hoops, half way between two of them
  // beside the sling, and through its lug, which stands in the shell's wall.
  const rim = scaled<Dimension>(scaled<Dimension>(0.5, hoop.wide), diameter);
  const wall = scaled<Dimension>(difference<Dimension>(0.5, scaled(0.5, shell)), diameter);
  const halfHoop = scaled<Dimension>(0.5, hoop.height);
  const top = sum<Dimension>(1, hoop.proud);
  const tension =
    rods === null
      ? null
      : {
          parts: [
            rodPart<Dimension>(
              "rod",
              scaled(scaled(0.5, rods.thick), diameter),
              { x: rim, y: scaled(halfHoop, depth) },
              {
                x: rim,
                y: sum(foot, scaled(difference(top, halfHoop), depth)),
              },
              colors.chrome,
              false,
            ),
            boxPart<Dimension>(
              "lug",
              difference(rim, wall),
              scaled(rods.lug.high, depth),
              scaled(rods.lug.wide, diameter),
              colors.chrome,
            ),
          ],
          connection: {
            parent: {
              part: null,
              offset: { x: wall, y: sum<Dimension>(foot, scaled(0.5, depth)) },
            },
            child: {
              part: "lug",
              align: { x: "min" as const, y: "center" as const },
            },
          },
          repeat: {
            ...COUNTED,
            parts: ["rod", "lug"],
            at: { part: null, turn: { y: quotient<Dimension>(180, rods.count) } },
            course: { type: "circle" as const },
            count: rods.count,
          },
        };
  // The strands lie on the lower skin's outer face.
  const strands =
    snares === null
      ? null
      : {
          part: rodPart<Dimension>(
            "snare",
            scaled(scaled(0.5, snares.thick), diameter),
            { x: scaled(scaled(-0.5, snares.long), diameter) },
            { x: scaled(scaled(0.5, snares.long), diameter) },
            colors.snares,
            false,
          ),
          repeat: {
            ...COUNTED,
            parts: ["snare"],
            at: {
              part: null,
              offset: {
                y: difference<Dimension>(
                  foot,
                  scaled(scaled(0.5, snares.thick), diameter),
                ),
              },
            },
            course: {
              type: "line" as const,
              along: "z" as const,
              align: "center" as const,
              length: scaled<Dimension>(snares.wide, diameter),
            },
            count: snares.count,
          },
        };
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
        kind: { value: "sideDrum", options: INSTRUMENT_OPTIONS },
      },
    },
    parts: [
      ...drum.parts,
      ...(tension === null ? [] : tension.parts),
      ...(strands === null ? [] : [strands.part]),
    ],
    repeats: [tension, strands].flatMap((row) => (row === null ? [] : [row.repeat])),
    // A rod goes through the rims of both hoops and its lug, which stands in the shell's wall.
    fits: tension === null
      ? []
      : [
          { parts: ["shellHoop", "shellResonantHoop", "rod", "lug"] },
          { parts: ["shell", "lug"], depth: scaled(scaled(0.5, shell), diameter) },
        ],
    connections: [...drum.connections, ...(tension === null ? [] : [tension.connection])],
    relations: strands === null
      ? []
      : [{ type: "apart", things: ["snare"], from: ["snare", "shellResonantHoop"] }],
    sites: touching([
      {
        id: "head",
        at: { part: "shellHead", align: { y: "max" } },
        width: diameter,
        depth: diameter,
      },
      {
        id: "sling",
        at: {
          part: null,
          offset: {
            x: scaled(0.5, diameter),
            y: sum(foot, scaled(difference(top, hoop.height), depth)),
          },
        },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
type Dimension = InstrumentDimension;

/** The names `rod1`, `rod2` and so on. */
const COUNTED = { first: 1, separator: "" } as const;
