import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { placeAt } from "../device-parts/placeAt";
import { scaled } from "../authored-measures/scaled";
import { JELLYFISH_UNITS } from "./JELLYFISH_UNITS";

type Dimension = AutoMovieArchetypeJellyfish.Dimension;

/** Authored numbers of tentacles and mouth arms. */
const TENTACLES: number = 8;
const ARMS: number = 4;

/** Authored spread of the tentacles' ends, as a share of the bell's radius. */
const TRAIL: number = 0.75;

/** Authored length of a mouth arm, as a share of a tentacle's. */
const ARM: number = 0.45;

const JELLY: string = "#c9b3dd";

/** A domed bell with trailing tentacles and mouth arms. */
export function createJellyfishArchetype(
  params: AutoMovieArchetypeJellyfish.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeJellyfish.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const bellDiameter = { dimension: "bellDiameter" } as const;
  const bellHeight = { dimension: "bellHeight" } as const;
  const bellWall = { dimension: "bellWall" } as const;
  const tentacleLength = { dimension: "tentacleLength" } as const;
  const radius = scaled<Dimension>(0.5, bellDiameter);
  const root = difference<Dimension>(radius, scaled(0.5, bellWall));
  const behind = scaled<Dimension>(-1, tentacleLength);
  return {
    type: "model",
    location,
    id: id ?? "jellyfish",
    name: "jellyfish",
    draw: {
      family: "jellyfish",
      units: JELLYFISH_UNITS,
      seed,
      fixed,
      limits: authoredLimits(JELLYFISH_UNITS, {
        bellDiameter: "The bell is round.",
        bellHeight: "The bell is domed.",
        bellWall: "The bell is made of jelly.",
        tentacleLength: "The tentacles trail.",
        mass: "The animal weighs something.",
      }),
      constraints: [
        {
          terms: { bellHeight: 1, bellWall: -1 },
          minimum: 0,
          reason: "The bell is hollow under its top.",
        },
        {
          terms: { bellDiameter: 0.5, bellWall: -1 },
          minimum: 0,
          reason: "The bell is hollow inside its margin.",
        },
      ],
    },
    parts: [
      {
        id: "bell",
        color: JELLY,
        opacity: 0.6,
        shape: {
          type: "dome",
          radii: { x: radius, y: bellHeight, z: radius },
          wall: bellWall,
          latitude: { from: 0, to: 90 },
          latitudes: 6,
          longitudes: 24,
        },
      },
      ...Array.from({ length: ARMS }, (_, index) => ({
        id: `mouthArm${index + 1}`,
        color: JELLY,
        shape: {
          type: "strut" as const,
          radius: scaled<Dimension>(0.6, bellWall),
          round: true,
          from: {
            part: null,
            offset: { z: scaled<Dimension>(0.7, bellHeight) },
            turn: { z: (360 / ARMS) * index },
            reach: { x: scaled<Dimension>(0.12, radius) },
          },
          to: {
            part: null,
            offset: { z: scaled<Dimension>(-ARM, tentacleLength) },
            turn: { z: (360 / ARMS) * index },
            reach: { x: scaled<Dimension>(0.25, radius) },
          },
        },
      })),
      ...Array.from({ length: TENTACLES }, (_, index) => ({
        id: `thread${index + 1}`,
        color: JELLY,
        shape: {
          type: "strut" as const,
          radius: scaled<Dimension>(0.15, bellWall),
          from: {
            part: null,
            turn: { z: (360 / TENTACLES) * index },
            reach: { x: root },
          },
          to: {
            part: null,
            offset: { z: behind },
            turn: { z: (360 / TENTACLES) * index },
            reach: { x: scaled<Dimension>(TRAIL, radius) },
          },
        },
      })),
    ],
    connections: [placeAt<Dimension>("bell", {}, undefined, { x: 90 })],
    joints: Array.from(
      { length: TENTACLES },
      (_, index) =>
        ({
          id: `tentacle${index + 1}`,
          kind: "ball",
          at: { part: `thread${index + 1}`, align: { y: "min" } },
          lateral: { x: 1, y: 0, z: 0 },
          carries: [`thread${index + 1}`],
          rides: null,
        }) as const,
    ),
    entity: { effectors: [] },
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
}
