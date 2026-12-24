import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { declareRadialLimbs } from "../jointed-legs/declareRadialLimbs";
import { SQUID_BUILD } from "./SQUID_BUILD";
import { SQUID_UNITS } from "./SQUID_UNITS";

type Dimension = AutoMovieArchetypeSquid.Dimension;
type Affordance = AutoMovieArchetypeSquid.Affordance;

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/**
 * A pointed mantle with fins, a head, arms and two tentacles.
 *
 * An arm and a tentacle swing and twist without a limit: they are muscle without
 * a bone, so no joint stops them, and no study that states how wide a squid
 * spreads its arms was found.
 *
 * The channel `contraction` narrows the mantle about its axis. The mantle keeps its
 * length and the fins their size, and each fin beats as a stiff blade about that
 * axis, so no wave runs along its edge.
 */
export function createSquidArchetype(
  params: AutoMovieArchetypeSquid.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, build, ...fixed } = params;
  const made = { ...SQUID_BUILD, ...build };
  const mantleLength = { dimension: "mantleLength" } as const;
  const finSpan = { dimension: "finSpan" } as const;
  const share = (factor: number) =>
    scaled<Dimension>(factor, { dimension: "mantleDiameter" });
  const along = (factor: number) => scaled<Dimension>(factor, mantleLength);
  const mouth = share(-(made.headBack + made.mouth * made.headRadius));
  const arms = declareRadialLimbs<Dimension, Affordance>({
    count: made.arms,
    links: made.armLinks,
    part: (index) => `limb${index + 1}`,
    joint: (index) => `arm${index + 1}`,
    radius: share(made.armRadius),
    root: { along: mouth, out: share(made.armRoot) },
    tip: {
      along: difference(mouth, { dimension: "armLength" }),
      out: share(made.armSpread),
    },
    limits: {},
    color: made.color,
  });
  const tentacles = declareRadialLimbs<Dimension, Affordance>({
    count: SIDES.length,
    links: made.tentacleLinks,
    part: (index) => `${SIDES[index]![0]}Limb`,
    joint: (index) => `${SIDES[index]![0]}Tentacle`,
    radius: share(made.tentacleRadius),
    root: { along: mouth, out: share(made.tentacleRoot) },
    tip: {
      along: difference(mouth, { dimension: "tentacleLength" }),
      out: share(made.tentacleSpread),
    },
    limits: {},
    color: made.color,
  });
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
        color: made.color,
        shape: {
          type: "tube",
          stations: made.mantle.map(([place, radius]) => ({
            y: along(place),
            outer: share(0.5 * radius),
          })),
        },
      },
      ...SIDES.map(([side, x]) => ({
        id: `${side}Fin`,
        color: made.color,
        shape: {
          type: "extrusion" as const,
          depth: share(made.finThickness),
          outer: [
            { x: 0, y: along(made.finRoot) },
            { x: scaled<Dimension>(0.5 * x, finSpan), y: along(made.finWidest) },
            { x: 0, y: mantleLength },
          ],
        },
      })),
      {
        id: "head",
        color: made.color,
        shape: { type: "sphere", radius: share(made.headRadius) },
      },
      ...SIDES.map(([side]) => ({
        id: `${side}Eye`,
        color: made.eyeColor,
        shape: { type: "sphere" as const, radius: share(made.eyeRadius) },
      })),
      rodPart<Dimension>(
        "funnel",
        share(made.funnelRadius),
        { y: share(made.funnelRoot[0]), z: share(made.funnelRoot[1]) },
        { y: share(made.funnelMouth[0]), z: share(made.funnelMouth[1]) },
        made.color,
        false,
      ),
      ...arms.parts,
      ...tentacles.parts,
    ],
    connections: [
      placeAt<Dimension>("mantle", {}, undefined, { x: 90 }),
      ...SIDES.map(([side]) =>
        placeAt<Dimension>(`${side}Fin`, {}, { z: "center" }, { x: 90 }),
      ),
      placeAt<Dimension>("head", { z: share(-made.headBack) }),
      ...SIDES.map(([side, x]) =>
        placeAt<Dimension>(`${side}Eye`, {
          x: share(made.eyeOut * x),
          z: share(-made.headBack),
        }),
      ),
    ],
    joints: [
      ...arms.joints,
      ...tentacles.joints,
      ...SIDES.map(([side, x]) => ({
        id: `${side}Fin` as const,
        kind: "hinge" as const,
        at: {
          part: null,
          facing: { out: { x: 0, y: 0, z: x }, along: { x, y: 0, z: 0 } },
        },
        travel: made.finBeat,
        reverse: made.finBeat,
        carries: [`${side}Fin`],
        rides: null,
      })),
    ],
    entity: { effectors: [] },
    rig: {
      channels: [
        {
          id: "contraction",
          unit: "share",
          range: { least: 0, most: 1 },
          rest: 0,
        },
      ],
    },
    outputs: (["x", "z"] as const).map((axis) => ({
      channel: "contraction",
      factor: -made.jet,
      to: { type: "scale" as const, part: "mantle", axis },
    })),
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
}
