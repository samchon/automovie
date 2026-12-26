import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { declareRadialLimbs } from "../jointed-legs/declareRadialLimbs";
import { ovalBody } from "../profile-loft/ovalBody";
import { SQUID_BUILD } from "./SQUID_BUILD";
import { SQUID_COLORS } from "./SQUID_COLORS";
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
 * The channel `contraction` carries the mantle to its narrow form at the length it
 * has. Each fin bows from its root to its edge as it beats.
 */
export function createSquidArchetype(
  params: AutoMovieArchetypeSquid.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, build, colors: own, detail, ...fixed } = params;
  const made = { ...SQUID_BUILD, ...build };
  const colors = { ...SQUID_COLORS, ...own };
  const mantleLength = { dimension: "mantleLength" } as const;
  const finSpan = { dimension: "finSpan" } as const;
  const share = (factor: number) =>
    scaled<Dimension>(factor, { dimension: "mantleDiameter" });
  const along = (factor: number) => scaled<Dimension>(factor, mantleLength);
  const mantle = (width: number) =>
    ({
      type: "tube",
      stations: made.mantle.map(([place, radius]) => ({
        y: along(place),
        outer: share(0.5 * radius * width),
      })),
    }) as const;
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
    color: colors.limbs,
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
    color: colors.limbs,
  });
  const model: IAutoMovieModelDeclaration<Affordance, Dimension> = {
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
    },
    parts: [
      {
        id: "mantle",
        roughness: 0.8,
        color: colors.body,
        shape: mantle(1),
      },
      ...SIDES.map(([side, x]) => ({
        id: `${side}Fin`,
        roughness: 0.8,
        color: colors.body,
        shape: {
          type: "loft" as const,
          // The whole root along the mantle, then an edge as long as the fin is thick.
          outer: [
            [0, along(made.finRoot), mantleLength] as const,
            [
              scaled<Dimension>(0.5 * x, finSpan),
              difference(along(made.finWidest), share(0.5 * made.finThickness)),
              sum(along(made.finWidest), share(0.5 * made.finThickness)),
            ] as const,
          ].map(([out, near, far]) =>
            ([
              [near, -0.5],
              [far, -0.5],
              [far, 0.5],
              [near, 0.5],
            ] as const).map(([z, up]) => ({
              x: out,
              y: share(up * made.finThickness),
              z,
            })),
          ),
        },
      })),
      {
        id: "head",
        roughness: 0.8,
        color: colors.body,
        shape: { type: "sphere", radius: share(made.headRadius) },
      },
      ...SIDES.map(([side]) => ({
        id: `${side}Eye`,
        roughness: 0.8,
        color: colors.eyes,
        shape: { type: "sphere" as const, radius: share(made.eyeRadius) },
      })),
      {
        ...rodPart<Dimension>(
          "funnel",
          share(made.funnelRadius),
          { y: share(made.funnelRoot[0]), z: share(made.funnelRoot[1]) },
          { y: share(made.funnelMouth[0]), z: share(made.funnelMouth[1]) },
          colors.body,
          false,
        ),
        roughness: 0.8,
      },
      ...arms.parts,
      ...tentacles.parts,
    ],
    connections: [
      placeAt<Dimension>("mantle", {}, undefined, { x: 90 }),
      ...SIDES.map(([side]) => placeAt<Dimension>(`${side}Fin`, {})),
      placeAt<Dimension>("head", { z: share(-made.headBack) }),
      ...SIDES.map(([side, x]) =>
        placeAt<Dimension>(`${side}Eye`, {
          x: share(made.eyeOut * x),
          z: share(-made.headBack),
        }),
      ),
    ],
    fits: [
      ...arms.fits,
      ...tentacles.fits,
      ...(made.headRadius > made.headBack
        ? [{ parts: ["mantle", "head"], depth: share(made.headRadius - made.headBack) }]
        : []),
      ...(made.headRadius + made.eyeRadius > made.eyeOut
        ? [{
            parts: ["head", "leftEye", "rightEye"],
            depth: share(made.headRadius + made.eyeRadius - made.eyeOut),
          }]
        : []),
      {
        parts: ["mantle", "head", "funnel"],
        depth: share(
          Math.max(
            made.funnelRadius,
            0.5 * Math.max(...made.mantle.map(([, r]) => r)) +
              made.funnelRadius -
              Math.abs(made.funnelRoot[0]),
          ),
        ),
      },
      {
        parts: ["mantle", "leftFin", "rightFin"],
        depth: share(0.5 * Math.max(...made.mantle.map(([, r]) => r))),
      },
      {
        parts: [
          "head",
          ...Array.from({ length: made.arms }, (_, i) => `limb${i + 1}`),
          "leftLimb",
          "rightLimb",
        ],
        depth: share(
          Math.max(
            Math.max(made.armRadius, made.tentacleRadius),
            (1 - made.mouth) * made.headRadius +
              Math.max(made.armRadius, made.tentacleRadius),
          ),
        ),
      },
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
    bends: SIDES.map(([side, x]) => ({
      id: `${side}FinBow`,
      part: `${side}Fin`,
      about: { x: 0, y: 0, z: -x },
      turn: made.finBow,
      longest: scaled(1 / 8, finSpan),
      halvings: 2,
      held: "first" as const,
      by: { coordinate: { of: `${side}Fin` }, full: made.finBeat },
    })),
    formings: [
      {
        id: "jets",
        part: "mantle",
        by: { of: "contraction" },
        rows: [{ at: 0 }, { at: 1, shape: mantle(1 - made.jet) }],
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
  if (detail !== "high") return model;
  const radius = share(made.headRadius);
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [{ part: "head", form: ovalBody(radius, radius, radius) }],
  });
}
