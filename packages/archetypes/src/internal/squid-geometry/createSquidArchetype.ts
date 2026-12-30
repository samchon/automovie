import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import { ANIMAL_DETAILS } from "../animal-detail/ANIMAL_DETAILS";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { profiledAnimal } from "../animal-detail/profiledAnimal";
import { countLimit } from "../authored-measures/countLimit";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { dressModel } from "../detail-forms/dressModel";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { declareRadialLimbs } from "../jointed-legs/declareRadialLimbs";
import { SQUID_BUILD } from "./SQUID_BUILD";
import { SQUID_COLORS } from "./SQUID_COLORS";
import { SQUID_UNITS } from "./SQUID_UNITS";

type Dimension = AutoMovieArchetypeSquid.DrawKey;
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
  const draw: IAutoMovieModelDeclaration<AutoMovieArchetypeSquid.Affordance, AutoMovieArchetypeSquid.DrawKey>["draw"] = {
    family: "squid",
    units: SQUID_UNITS,
    seed,
    fixed: { ...fixed, arms: made.arms, armLinks: made.armLinks, tentacleLinks: made.tentacleLinks, mantleStations: made.mantle.length },
    limits: {
      ...authoredLimits(SQUID_UNITS, {
        mantleLength: "The mantle is long.",
        mantleDiameter: "The mantle is round.",
        finSpan: "The fins stand out from the mantle.",
        armLength: "The arms trail.",
        tentacleLength: "The tentacles trail.",
        mass: "The animal weighs something.",
      }),
      arms: countLimit<Dimension>(0, "The animal can lack arms.", MOST_COPIES),
      armLinks: countLimit<Dimension>(1, "An arm needs a link.", MOST_COPIES),
      tentacleLinks: countLimit<Dimension>(1, "A tentacle needs a link.", MOST_COPIES),
      mantleStations: countLimit<Dimension>(2, "The mantle needs a rim and a tip.", MOST_COPIES),
    },
  };
  const colors = { ...SQUID_COLORS, ...own };
  const mantleLength = { dimension: "mantleLength" } as const;
  const finSpan = { dimension: "finSpan" } as const;
  const share = (factor: IAutoMovieModelDeclaration.IExpression<never>) =>
    scaled<Dimension>(factor, { dimension: "mantleDiameter" });
  const along = (factor: number) => scaled<Dimension>(factor, mantleLength);
  const mantle = (width: IAutoMovieModelDeclaration.IExpression<never>) =>
    ({
      type: "tube",
      stations: made.mantle.map(([place, radius]) => ({
        y: along(place),
        outer: share(scaled(0.5, scaled(radius, width))),
      })),
    }) as const;
  // The mantle's radius where it is widest, and that of the thicker kind of limb.
  const widest = made.mantle
    .map(([, radius]) => share(scaled(0.5, radius)))
    .reduce<IAutoMovieModelDeclaration.IExpression<Dimension>>((left, right) => larger<Dimension>(left, right), share(0));
  const seating = (radius: number) => {
    const limb = share(radius);
    return larger(limb, sum(share(scaled(difference(1, made.mouth), made.headRadius)), limb));
  };
  const eyeReach = sum<never>(made.headRadius, made.eyeRadius);
  const mouth = share(scaled(-1, sum(made.headBack, scaled(made.mouth, made.headRadius))));
  const arms = declareRadialLimbs<Dimension>({
    count: { name: "arms", value: made.arms, least: 0, most: MOST_COPIES, reason: "The animal can lack arms." },
    links: { name: "armLinks", value: made.armLinks, least: 1, most: MOST_COPIES, reason: "An arm needs a link." },
    names: [{ part: "limb{limb}", joint: "arm{limb}" }],
    attachment: { fits: [{ parts: ["head", "limb{limb}"], depth: seating(made.armRadius) }] },
    radius: share(made.armRadius),
    root: { along: mouth, out: share(made.armRoot) },
    tip: {
      along: difference(mouth, { dimension: "armLength" }),
      out: share(made.armSpread),
    },
    limits: {},
    color: colors.limbs,
  });
  const tentacles = declareRadialLimbs<Dimension>({
    count: { name: "tentacles", value: SIDES.length, least: 2, most: 2, reason: "One tentacle on each side." },
    links: { name: "tentacleLinks", value: made.tentacleLinks, least: 1, most: MOST_COPIES, reason: "A tentacle needs a link." },
    names: SIDES.map(([side]) => ({ part: side + "Limb", joint: side + "Tentacle" })),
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
    draw,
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
              scaled<Dimension>(scaled(0.5, x), finSpan),
              difference(along(made.finWidest), share(scaled(0.5, made.finThickness))),
              sum(along(made.finWidest), share(scaled(0.5, made.finThickness))),
            ] as const,
          ].map(([out, near, far]) =>
            ([
              [near, -0.5],
              [far, -0.5],
              [far, 0.5],
              [near, 0.5],
            ] as const).map(([z, up]) => ({
              x: out,
              y: share(scaled(up, made.finThickness)),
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
    ],
    connections: [
      placeAt<Dimension>("mantle", {}, undefined, { x: 90 }),
      ...SIDES.map(([side]) => placeAt<Dimension>(`${side}Fin`, {})),
      placeAt<Dimension>("head", { z: share(scaled<never>(-1, made.headBack)) }),
      ...SIDES.map(([side, x]) =>
        placeAt<Dimension>(`${side}Eye`, {
          x: share(scaled(x, made.eyeOut)),
          z: share(scaled<never>(-1, made.headBack)),
        }),
      ),
    ],
    fits: [
      {
        enabled: { operator: ">", left: made.headRadius, right: made.headBack },
        parts: ["mantle", "head"],
        depth: share(difference(made.headRadius, made.headBack)),
      },
      {
        enabled: { operator: ">", left: eyeReach, right: made.eyeOut },
        parts: ["head", "leftEye", "rightEye"],
        depth: share(difference(eyeReach, made.eyeOut)),
      },
      {
        parts: ["mantle", "head", "funnel"],
        depth: larger(
          share(made.funnelRadius),
          sum(widest, share(difference(made.funnelRadius, larger(made.funnelRoot[0], scaled(-1, made.funnelRoot[0]))))),
        ),
      },
      {
        parts: ["mantle", "leftFin", "rightFin"],
        depth: widest,
      },
    ],
    groups: [
      arms,
      {
        ...tentacles,
        atFirst: {
          ...tentacles.atFirst,
          fits: [{ parts: ["head", "leftLimb", "rightLimb"], depth: seating(made.tentacleRadius) }],
        },
      },
    ],
    joints: [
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
      longest: scaled(0.125, finSpan),
      halvings: 2,
      held: "first" as const,
      by: { coordinate: { of: `${side}Fin` }, full: made.finBeat },
    })),
    formings: [
      {
        id: "jets",
        part: "mantle",
        by: { of: "contraction" },
        rows: [{ at: 0 }, { at: 1, shape: mantle(difference(1, made.jet)) }],
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
  return profiledAnimal(dressModel(model, detail, ANIMAL_DETAILS.squid), {
    name: "mantleStations", value: made.mantle.length, least: 2, reason: "The mantle needs a rim and a tip.",
  });
}
