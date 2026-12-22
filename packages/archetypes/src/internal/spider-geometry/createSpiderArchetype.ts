import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import { declareJointedLegs } from "../jointed-legs/declareJointedLegs";
import { mirrorLegs } from "../jointed-legs/mirrorLegs";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { placeAt } from "../device-parts/placeAt";
import { scaled } from "../authored-measures/scaled";
import { SPIDER_UNITS } from "./SPIDER_UNITS";

type Dimension = AutoMovieArchetypeSpider.Dimension;

/** The legs of the left side, front to back, in body lengths. */
const LEGS_LEFT = [
  [
    [0.15, 0.3, 0.34],
    [0.42, 0.72, 0.64],
    [0.7, 0, 1.02],
  ],
  [
    [0.17, 0.3, 0.25],
    [0.58, 0.72, 0.38],
    [0.98, 0, 0.56],
  ],
  [
    [0.17, 0.3, 0.15],
    [0.58, 0.7, 0.02],
    [0.98, 0, -0.18],
  ],
  [
    [0.15, 0.3, 0.06],
    [0.46, 0.74, -0.24],
    [0.76, 0, -0.74],
  ],
] as const;

/** Authored bodies in body lengths: their half sizes and their centre. */
const BODIES = [
  { id: "foreBody", radii: [0.19, 0.13, 0.25], y: 0.32, z: 0.21 },
  { id: "abdomen", radii: [0.22, 0.19, 0.28], y: 0.36, z: -0.26 },
] as const;

const BROWN: string = "#4a3528";

/** A fore body and an abdomen on four pairs of jointed legs. */
export function createSpiderArchetype(
  params: AutoMovieArchetypeSpider.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSpider.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const length = { dimension: "length" } as const;
  const share = (factor: number) => scaled<Dimension>(factor, length);
  const legs = declareJointedLegs<Dimension>(
    mirrorLegs("Leg", LEGS_LEFT),
    length,
    share(0.028),
    BROWN,
  );
  return {
    type: "model",
    location,
    id: id ?? "spider",
    name: "spider",
    draw: {
      family: "spider",
      units: SPIDER_UNITS,
      seed,
      fixed,
      limits: authoredLimits(SPIDER_UNITS, {
        length: "The spider has a body.",
        mass: "The spider weighs something.",
      }),
    },
    parts: [
      ...BODIES.map(({ id: body, radii: [x, y, z] }) => ({
        id: body,
        color: BROWN,
        shape: {
          type: "ellipsoid" as const,
          radii: { x: share(x), y: share(y), z: share(z) },
          latitudes: 8,
          longitudes: 16,
        },
      })),
      ...legs.parts,
    ],
    connections: BODIES.map(({ id: body, y, z }) =>
      placeAt<Dimension>(body, { y: share(y), z: share(z) }),
    ),
    joints: legs.joints,
    entity: { effectors: legs.effectors },
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
