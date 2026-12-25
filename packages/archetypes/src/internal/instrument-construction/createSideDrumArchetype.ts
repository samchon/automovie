import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import type { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { rodPart } from "../device-parts/rodPart";
import { declareDrum } from "../drum-kit/declareDrum";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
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
  const rim = scaled<Dimension>(hoop.wide / 2, diameter);
  const wall = scaled<Dimension>(0.5 - shell / 2, diameter);
  const tension =
    rods === null
      ? []
      : Array.from({ length: rods.count }, (_, index) => {
          const beside = (y: Bind, reach: Bind) => ({
            part: null,
            offset: { y },
            turn: { y: (360 * (index + 0.5)) / rods.count },
            reach: { x: reach },
          });
          const half = scaled<Dimension>(hoop.height / 2, depth);
          return {
            parts: [
              {
                id: `rod${index + 1}`,
                color: colors.chrome,
                shape: {
                  type: "strut" as const,
                  radius: scaled<Dimension>(rods.thick / 2, diameter),
                  from: beside(half, rim),
                  to: beside(
                    sum(foot, scaled(1 + hoop.proud - hoop.height / 2, depth)),
                    rim,
                  ),
                },
              },
              boxPart<Dimension>(
                `lug${index + 1}`,
                difference(rim, wall),
                scaled(rods.lug.high, depth),
                scaled(rods.lug.wide, diameter),
                colors.chrome,
              ),
            ],
            connection: {
              parent: beside(sum(foot, scaled(0.5, depth)), wall),
              child: {
                part: `lug${index + 1}`,
                align: { x: "min" as const, y: "center" as const },
              },
            },
          };
        });
  // The strands lie on the lower skin's outer face.
  const strands = snares === null
    ? []
    : Array.from({ length: snares.count }, (_, index) => {
        const radius = scaled<Dimension>(snares.thick / 2, diameter);
        const y = difference<Dimension>(foot, radius);
        const z = scaled<Dimension>(
          snares.wide * (index / (snares.count - 1) - 0.5),
          diameter,
        );
        return rodPart<Dimension>(
          `snare${index + 1}`,
          radius,
          { x: scaled(-snares.long / 2, diameter), y, z },
          { x: scaled(snares.long / 2, diameter), y, z },
          colors.snares,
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
        kind: { value: "sideDrum", options: INSTRUMENT_OPTIONS },
      },
    },
    parts: [...drum.parts, ...tension.flatMap((rod) => rod.parts), ...strands],
    // A rod goes through the rims of both hoops and its lug, which stands in the shell's wall.
    fits: tension.flatMap(({ parts: [rod, lug] }) => [
      { parts: ["shellHoop", "shellResonantHoop", rod!.id, lug!.id], depth: scaled(rods!.thick / 2, diameter) },
      { parts: ["shell", lug!.id], depth: scaled(shell / 2, diameter) },
    ]),
    connections: [...drum.connections, ...tension.map((rod) => rod.connection)],
    relations: strands.length === 0
      ? []
      : [
          {
            type: "apart",
            things: strands.map(({ id }) => id),
            from: strands.map(({ id }) => id),
          },
          {
            type: "apart",
            things: strands.map(({ id }) => id),
            from: ["shellResonantHoop"],
          },
        ],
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
            y: sum(foot, scaled(1 + hoop.proud - hoop.height, depth)),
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
type Dimension = AutoMovieArchetypeInstrument.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
