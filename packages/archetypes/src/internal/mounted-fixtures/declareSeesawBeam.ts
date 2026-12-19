import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { SEESAW_HANDLE } from "./SEESAW_HANDLE";
import { SEESAW_RISE } from "./SEESAW_RISE";
import { SEESAW_SEAT } from "./SEESAW_SEAT";

/**
 * A beam centred on its pivot, with a seat and a handle bar at each end. Each
 * rider faces the pivot.
 */
export function declareSeesawBeam(
  length: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeesaw.BeamAffordance,
  AutoMovieArchetypeSeesaw.BeamDimension
> {
  // A figure of the beam as a law of its length.
  const law = (factor: number, inboard: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [{ factor, powers: { length: 1 } }, { factor: inboard }],
      },
      { length },
    );
  // 12 kg a metre of steel beam: a provisional construction estimate.
  const mass: number = law(12, 0);
  const ends = [
    {
      seat: "frontSeat",
      bar: "frontHandleBar",
      left: "frontLeftHandle",
      right: "frontRightHandle",
      end: 1,
      tip: "max",
    },
    {
      seat: "rearSeat",
      bar: "rearHandleBar",
      left: "rearLeftHandle",
      right: "rearRightHandle",
      end: -1,
      tip: "min",
    },
  ] as const;
  return {
    name: "seesaw beam",
    dimensions: {
      family: "seesawBeam",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: { length: "m", mass: "kg" },
    },
    derived: { length, mass },
    parts: [
      {
        id: "beam",
        color: "#ffb703",
        shape: { type: "box", width: 0.12, height: 0.08, depth: length },
      },
      ...ends.map(({ bar, end, tip }): IAutoMovieModelElement => {
        // Inboard of the seat by the handle's distance, from the beam's end.
        const across = (x: number) =>
          ({
            part: "beam",
            align: { z: tip },
            offset: {
              x,
              y: SEESAW_SEAT + SEESAW_RISE,
              z: -end * (0.15 + SEESAW_HANDLE),
            },
          }) as const;
        return {
          id: bar,
          color: "#333333",
          shape: {
            type: "strut",
            radius: 0.015,
            from: across(-0.15),
            to: across(0.15),
          },
        };
      }),
    ],
    sites: ends.flatMap(
      ({
        seat,
        bar,
        left,
        right,
        end,
        tip,
      }): IAutoMovieModelSite<AutoMovieArchetypeSeesaw.BeamAffordance>[] => [
        {
          id: seat,
          kind: "seat",
          // The seat's middle lies 0.3 m inboard of the beam's end.
          at: {
            part: "beam",
            align: { z: tip },
            offset: { y: SEESAW_SEAT, z: -end * 0.3 },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: -end, y: 0, z: 0 },
            },
          },
          width: 0.3,
          depth: 0.3,
        },
        ...[
          { id: left, x: -end * 0.12 },
          { id: right, x: end * 0.12 },
        ].map(
          ({
            id,
            x,
          }): IAutoMovieModelSite<AutoMovieArchetypeSeesaw.BeamAffordance> => ({
            id,
            kind: "handle",
            symmetry: "round",
            grip: "power",
            at: {
              part: bar,
              axes: "model",
              offset: { x },
              facing: { out: { x: 0, y: 0, z: end } },
            },
            length: 0.1,
            aperture: 0.03,
          }),
        ),
      ],
    ),
    physics: { mass, material: "steel" },
  };
}
