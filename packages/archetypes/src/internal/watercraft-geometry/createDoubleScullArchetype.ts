import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { DOUBLE_SCULL_BANDS } from "./DOUBLE_SCULL_BANDS";
import { DOUBLE_SCULL_DECK } from "./DOUBLE_SCULL_DECK";
import { DOUBLE_SCULL_FLOOR } from "./DOUBLE_SCULL_FLOOR";
import { DOUBLE_SCULL_PAINT } from "./DOUBLE_SCULL_PAINT";
import { DOUBLE_SCULL_RIM } from "./DOUBLE_SCULL_RIM";
import { DOUBLE_SCULL_UNITS } from "./DOUBLE_SCULL_UNITS";
import { DOUBLE_SCULL_VEHICLE } from "./DOUBLE_SCULL_VEHICLE";
import { DOUBLE_SCULL_WALL } from "./DOUBLE_SCULL_WALL";
import { declareHullWall } from "./declareHullWall";
import { declareSculler } from "./declareSculler";

/** A two-station racing shell with four articulated sculls. */
export function createDoubleScullArchetype(
  params: AutoMovieArchetypeDoubleScull.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDoubleScull.Affordance,
  AutoMovieArchetypeDoubleScull.Dimension
> {
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeDoubleScull.Dimension> = {
    family: "doubleScull",
    units: DOUBLE_SCULL_UNITS,
    seed,
    fixed: params,
    bands: DOUBLE_SCULL_BANDS,
  };
  // The stock shell has exactly one hull and one rig for every seed.
  const length = DOUBLE_SCULL_BANDS.length.minimum;
  const beam = DOUBLE_SCULL_BANDS.beam.minimum;
  const oarLength = DOUBLE_SCULL_BANDS.oarLength.minimum;
  const mass = { dimension: "mass" } as const;
  // Station, half-width at the chine, keel and chine height. The chine sweeps up
  // with the keel at the ends. The footwells lie open between the third and the
  // fourth.
  const aft = [
    [-0.5 * length, 0.004, 0.072, 0.1],
    [-0.37 * length, 0.19 * beam, -0.055, 0],
    [-0.22 * length, 0.5 * beam, DOUBLE_SCULL_FLOOR, 0],
  ] as const;
  const fore = [
    [0.22 * length, 0.5 * beam, DOUBLE_SCULL_FLOOR, 0],
    [0.38 * length, 0.28 * beam, -0.055, 0],
    [0.5 * length, 0.004, 0.072, 0.1],
  ] as const;
  const stations = [
    declareSculler("bow", 0.83, oarLength),
    declareSculler("stroke", -0.96, oarLength),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "doubleScull",
    name: "double scull",
    draw,
    runningGear: DOUBLE_SCULL_VEHICLE,
    parts: [
      declareHullWall(
        "shell",
        DOUBLE_SCULL_PAINT,
        [...aft, ...fore].map(([z, half, keel, chine]) => ({
          z,
          outer: [
            [1.1 * half, DOUBLE_SCULL_RIM],
            [half, chine],
            [0.57 * half, keel],
          ],
          inner: [
            [0.92 * 1.1 * half, DOUBLE_SCULL_RIM],
            [0.92 * half, chine + DOUBLE_SCULL_WALL],
            [
              0.92 * 0.57 * half,
              (keel + DOUBLE_SCULL_WALL),
            ],
          ],
        })),
      ),
      ...(
        [
          ["aft", aft],
          ["fore", fore],
        ] as const
      ).map(
        ([end, sections]): IAutoMovieModelElement => ({
          id: `deck-${end}`,
          shape: {
            type: "loft",
            outer: sections.map(([z, half]) => {
              const x: number = 1.1 * half;
              const left: number = -x;
              const under: number = DOUBLE_SCULL_RIM - DOUBLE_SCULL_WALL;
              return [
                { x: left, y: DOUBLE_SCULL_RIM, z },
                { x, y: DOUBLE_SCULL_RIM, z },
                { x, y: under, z },
                { x: left, y: under, z },
              ];
            }),
          },
          color: DOUBLE_SCULL_DECK,
        }),
      ),
      ...stations.flatMap((station) => station.parts),
    ],
    connections: stations.flatMap((station) => station.connections ?? []),
    joints: stations.flatMap((station) => station.joints ?? []),
    sites: stations.flatMap((station) => station.sites ?? []),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
