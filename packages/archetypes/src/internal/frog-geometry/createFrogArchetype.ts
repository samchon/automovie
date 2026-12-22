import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFrog } from "../../models/animals/wildlife/AutoMovieArchetypeFrog";
import { declareJointedLegs } from "../jointed-legs/declareJointedLegs";
import { mirrorLegs } from "../jointed-legs/mirrorLegs";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { placeAt } from "../device-parts/placeAt";
import { scaled } from "../authored-measures/scaled";
import { FROG_UNITS } from "./FROG_UNITS";

type Dimension = AutoMovieArchetypeFrog.Dimension;

/** The left legs by their joints, in snout-to-vent lengths. */
const HIND_LEFT = [
  [0.15, 0.28, -0.32],
  [0.4, 0.26, 0.04],
  [0.3, 0.06, -0.34],
  [0.46, 0, 0.02],
] as const;
const FORE_LEFT = [
  [0.15, 0.28, 0.14],
  [0.29, 0.18, 0.06],
  [0.25, 0, 0.22],
] as const;

/** Authored bodies in lengths: their half sizes and their centre. */
const BODIES = [
  { id: "trunk", radii: [0.22, 0.17, 0.4], y: 0.32, z: -0.05 },
  { id: "head", radii: [0.19, 0.12, 0.2], y: 0.4, z: 0.35 },
] as const;

const GREEN: string = "#5f7f3a";

/** A trunk and a head on two folded hind legs and two forelegs. */
export function createFrogArchetype(
  params: AutoMovieArchetypeFrog.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFrog.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const length = { dimension: "length" } as const;
  const share = (factor: number) => scaled<Dimension>(factor, length);
  const legs = declareJointedLegs<Dimension>(
    [...mirrorLegs("Hind", [HIND_LEFT]), ...mirrorLegs("Fore", [FORE_LEFT])],
    length,
    share(0.04),
    GREEN,
  );
  const eyes = [
    ["leftEye", 1],
    ["rightEye", -1],
  ] as const;
  return {
    type: "model",
    location,
    id: id ?? "frog",
    name: "frog",
    draw: {
      family: "frog",
      units: FROG_UNITS,
      seed,
      fixed,
      limits: authoredLimits(FROG_UNITS, {
        length: "The frog has a body.",
        mass: "The frog weighs something.",
      }),
    },
    parts: [
      ...BODIES.map(({ id: body, radii: [x, y, z] }) => ({
        id: body,
        color: GREEN,
        shape: {
          type: "ellipsoid" as const,
          radii: { x: share(x), y: share(y), z: share(z) },
          latitudes: 10,
          longitudes: 20,
        },
      })),
      ...eyes.map(([eye]) => ({
        id: eye,
        color: "#1c1a12",
        shape: { type: "sphere" as const, radius: share(0.045) },
      })),
      ...legs.parts,
    ],
    connections: [
      ...BODIES.map(({ id: body, y, z }) =>
        placeAt<Dimension>(body, { y: share(y), z: share(z) }),
      ),
      ...eyes.map(([eye, x]) =>
        placeAt<Dimension>(eye, {
          x: share(0.11 * x),
          y: share(0.49),
          z: share(0.34),
        }),
      ),
    ],
    joints: legs.joints,
    entity: { root: "trunk", effectors: legs.effectors },
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
}
