import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCrab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";
import { declareJointedLegs } from "../jointed-legs/declareJointedLegs";
import { mirrorLegs } from "../jointed-legs/mirrorLegs";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { scaled } from "../authored-measures/scaled";
import { CRAB_UNITS } from "./CRAB_UNITS";

type Dimension = AutoMovieArchetypeCrab.Dimension;

/** The walking legs of the left side, front to back, in shell widths. */
const LEGS_LEFT = [
  [
    [0.36, 0.24, 0.16],
    [0.68, 0.42, 0.3],
    [0.92, 0, 0.46],
  ],
  [
    [0.38, 0.24, 0.06],
    [0.76, 0.44, 0.12],
    [1.04, 0, 0.2],
  ],
  [
    [0.38, 0.24, -0.05],
    [0.76, 0.44, -0.14],
    [1.04, 0, -0.26],
  ],
  [
    [0.34, 0.24, -0.15],
    [0.64, 0.4, -0.34],
    [0.86, 0, -0.56],
  ],
] as const;

/** Authored shell, claws and eyes, in shell widths. */
const SHELL = { x: 0.5, y: 0.13, z: 0.33, height: 0.28 } as const;
const CLAW = { x: 0.08, y: 0.06, z: 0.17 } as const;

const ORANGE: string = "#a8512f";
const DARK: string = "#5d2a1a";

/** A shell on four pairs of jointed legs, with raised claws. */
export function createCrabArchetype(
  params: AutoMovieArchetypeCrab.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCrab.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const width = { dimension: "width" } as const;
  const share = (factor: number) => scaled<Dimension>(factor, width);
  const legs = declareJointedLegs<Dimension>(
    mirrorLegs("Leg", LEGS_LEFT),
    width,
    share(0.025),
    ORANGE,
  );
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return {
    type: "model",
    location,
    id: id ?? "crab",
    name: "crab",
    draw: {
      family: "crab",
      units: CRAB_UNITS,
      seed,
      fixed,
      limits: authoredLimits(CRAB_UNITS, {
        width: "The shell is broad.",
        mass: "The crab weighs something.",
      }),
    },
    parts: [
      {
        id: "shell",
        color: ORANGE,
        shape: {
          type: "ellipsoid",
          radii: { x: share(SHELL.x), y: share(SHELL.y), z: share(SHELL.z) },
          latitudes: 8,
          longitudes: 20,
        },
      },
      ...sides.flatMap(([side, x]) => [
        rodPart<Dimension>(
          `${side}ClawArm`,
          share(0.035),
          { x: share(0.3 * x), y: share(0.26), z: share(0.2) },
          { x: share(0.48 * x), y: share(0.3), z: share(0.46) },
          ORANGE,
          true,
        ),
        rodPart<Dimension>(
          `${side}ClawWrist`,
          share(0.035),
          { x: share(0.48 * x), y: share(0.3), z: share(0.46) },
          { x: share(0.32 * x), y: share(0.28), z: share(0.58) },
          ORANGE,
          true,
        ),
        {
          id: `${side}Claw`,
          color: ORANGE,
          shape: {
            type: "ellipsoid" as const,
            radii: { x: share(CLAW.x), y: share(CLAW.y), z: share(CLAW.z) },
            latitudes: 6,
            longitudes: 12,
          },
        },
        {
          id: `${side}Eye`,
          color: DARK,
          shape: { type: "sphere" as const, radius: share(0.025) },
        },
      ]),
      ...legs.parts,
    ],
    connections: [
      placeAt<Dimension>("shell", { y: share(SHELL.height) }),
      ...sides.flatMap(([side, x]) => [
        placeAt<Dimension>(`${side}Claw`, {
          x: share(0.26 * x),
          y: share(0.28),
          z: share(0.7),
        }),
        placeAt<Dimension>(`${side}Eye`, {
          x: share(0.1 * x),
          y: share(0.345),
          z: share(0.3),
        }),
      ]),
    ],
    joints: legs.joints,
    entity: { effectors: legs.effectors },
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
    },
  };
}
