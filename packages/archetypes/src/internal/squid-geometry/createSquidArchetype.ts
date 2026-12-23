import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { scaled } from "../authored-measures/scaled";
import { SQUID_UNITS } from "./SQUID_UNITS";

type Dimension = AutoMovieArchetypeSquid.Dimension;

/** The mantle from its opening to its tip, in lengths and radii. */
const MANTLE = [
  [0, 0.9],
  [0.35, 1],
  [0.75, 0.66],
  [1, 0.05],
] as const;

/** Where the fins begin and are widest, in mantle lengths. */
const FIN = { root: 0.55, wide: 0.8 } as const;

/** Authored head, in mantle diameters: its radius and its centre's place. */
const HEAD = { radius: 0.36, back: 0.3 } as const;

const PINK: string = "#c98f86";
const DARK: string = "#1d1a1c";

/**
 * A pointed mantle with fins, a head and ten limbs.
 *
 * An arm and a tentacle swing and twist without a limit: they are muscle without
 * a bone, so no joint stops them, and no study that states how wide a squid
 * spreads its arms was found.
 */
export function createSquidArchetype(
  params: AutoMovieArchetypeSquid.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSquid.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const mantleLength = { dimension: "mantleLength" } as const;
  const mantleDiameter = { dimension: "mantleDiameter" } as const;
  const finSpan = { dimension: "finSpan" } as const;
  const armLength = { dimension: "armLength" } as const;
  const tentacleLength = { dimension: "tentacleLength" } as const;
  const share = (factor: number) =>
    scaled<Dimension>(factor, mantleDiameter);
  const mouth = share(-(HEAD.back + 0.8 * HEAD.radius));
  const behind = (reach: typeof armLength | typeof tentacleLength) =>
    difference<Dimension>(mouth, reach);
  const tentacles = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return {
    type: "model",
    location,
    id: id ?? "squid",
    name: "squid",
    draw: {
      family: "squid",
      units: SQUID_UNITS,
      seed,
      fixed,
      limits: authoredLimits(SQUID_UNITS, {
        mantleLength: "The mantle is long.",
        mantleDiameter: "The mantle is round.",
        finSpan: "The fins stand out from the mantle.",
        armLength: "The arms trail.",
        tentacleLength: "The tentacles trail.",
        mass: "The animal weighs something.",
      }),
      constraints: [
        {
          terms: { finSpan: 1, mantleDiameter: -1 },
          minimum: 0,
          reason: "The fins reach beyond the mantle.",
        },
      ],
    },
    parts: [
      {
        id: "mantle",
        color: PINK,
        shape: {
          type: "tube",
          segments: 20,
          stations: MANTLE.map(([along, radius]) => ({
            y: scaled<Dimension>(along, mantleLength),
            outer: share(0.5 * radius),
          })),
        },
      },
      {
        id: "fins",
        color: PINK,
        shape: {
          type: "extrusion",
          depth: share(0.06),
          outer: [
            { x: 0, y: scaled<Dimension>(FIN.root, mantleLength) },
            {
              x: scaled<Dimension>(0.5, finSpan),
              y: scaled<Dimension>(FIN.wide, mantleLength),
            },
            { x: 0, y: mantleLength },
            {
              x: scaled<Dimension>(-0.5, finSpan),
              y: scaled<Dimension>(FIN.wide, mantleLength),
            },
          ],
        },
      },
      {
        id: "head",
        color: PINK,
        shape: { type: "sphere", radius: share(HEAD.radius) },
      },
      ...tentacles.map(([side]) => ({
        id: `${side}Eye`,
        color: DARK,
        shape: { type: "sphere" as const, radius: share(0.1) },
      })),
      rodPart<Dimension>(
        "funnel",
        share(0.1),
        { y: share(-0.34) },
        { y: share(-0.42), z: share(-0.4) },
        PINK,
        false,
      ),
      ...Array.from({ length: 8 }, (_, index) => ({
        id: `limb${index + 1}`,
        color: PINK,
        shape: {
          type: "strut" as const,
          radius: share(0.055),
          round: true,
          from: {
            part: null,
            offset: { z: mouth },
            turn: { z: 45 * index },
            reach: { x: share(0.18) },
          },
          to: {
            part: null,
            offset: { z: behind(armLength) },
            turn: { z: 45 * index },
            reach: { x: share(0.26) },
          },
        },
      })),
      ...tentacles.map(([side, x]) =>
        rodPart<Dimension>(
          `${side}Limb`,
          share(0.035),
          { x: share(0.07 * x), z: mouth },
          { x: share(0.1 * x), z: behind(tentacleLength) },
          PINK,
          true,
        ),
      ),
    ],
    connections: [
      placeAt<Dimension>("mantle", {}, undefined, { x: 90 }),
      placeAt<Dimension>("fins", {}, { z: "center" }, { x: 90 }),
      placeAt<Dimension>("head", { z: share(-HEAD.back) }),
      ...tentacles.map(([side, x]) =>
        placeAt<Dimension>(`${side}Eye`, {
          x: share(0.33 * x),
          z: share(-HEAD.back),
        }),
      ),
    ],
    joints: [
      ...Array.from(
        { length: 8 },
        (_, index) =>
          ({
            id: `arm${index + 1}`,
            kind: "ball",
            at: { part: `limb${index + 1}`, align: { y: "min" } },
            lateral: { x: 1, y: 0, z: 0 },
            carries: [`limb${index + 1}`],
            rides: null,
          }) as const,
      ),
      ...tentacles.map(
        ([side]) =>
          ({
            id: `${side}Tentacle`,
            kind: "ball",
            at: { part: `${side}Limb`, align: { y: "min" } },
            lateral: { x: 1, y: 0, z: 0 },
            carries: [`${side}Limb`],
            rides: null,
          }) as const,
      ),
    ],
    entity: { effectors: [] },
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
}
