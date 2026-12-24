import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { placeAt } from "../device-parts/placeAt";
import { declareRadialLimbs } from "../jointed-legs/declareRadialLimbs";
import { JELLYFISH_BUILD } from "./JELLYFISH_BUILD";
import { JELLYFISH_UNITS } from "./JELLYFISH_UNITS";

/**
 * A domed bell with trailing tentacles and mouth arms.
 *
 * The channel `contraction` narrows the whole bell about its axis, and its slides
 * carry the tentacles' roots inward with the margin. The bell keeps its height and
 * its wall's share of the radius, so the margin does not curl under.
 */
export function createJellyfishArchetype(
  params: AutoMovieArchetypeJellyfish.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, build, ...fixed } = params;
  const made = { ...JELLYFISH_BUILD, ...build };
  const bellHeight = { dimension: "bellHeight" } as const;
  const bellWall = { dimension: "bellWall" } as const;
  const tentacleLength = { dimension: "tentacleLength" } as const;
  const radius = scaled<Dimension>(0.5, { dimension: "bellDiameter" });
  // From the middle of the bell's wall.
  const margin = difference(radius, scaled(0.5, bellWall));
  const inward = scaled(made.pulse, margin);
  const rims = Array.from({ length: made.tentacles }, (_, index) => ({
    id: `margin${index + 1}` as const,
    angle: ((2 * Math.PI) / made.tentacles) * index,
  }));
  const tentacles = declareRadialLimbs<Dimension, Affordance>({
    count: made.tentacles,
    links: made.tentacleLinks,
    part: (index) => `thread${index + 1}`,
    joint: (index) => `tentacle${index + 1}`,
    radius: scaled(made.tentacleRadius, bellWall),
    root: { along: 0, out: margin },
    rides: (index) => rims[index]!.id,
    tip: {
      along: scaled(-1, tentacleLength),
      out: scaled(made.tentacleSpread, radius),
    },
    limits: {},
    color: made.color,
  });
  const arms = declareRadialLimbs<Dimension, Affordance>({
    count: made.arms,
    links: made.armLinks,
    part: (index) => `mouthArm${index + 1}`,
    joint: (index) => `arm${index + 1}`,
    radius: scaled(made.armRadius, bellWall),
    root: {
      along: scaled(made.armHeight, bellHeight),
      out: scaled(made.armRoot, radius),
    },
    tip: {
      along: scaled(-made.armLength, tentacleLength),
      out: scaled(made.armSpread, radius),
    },
    limits: {},
    color: made.color,
  });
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
        color: made.color,
        opacity: made.opacity,
        shape: {
          type: "dome",
          radii: { x: radius, y: bellHeight, z: radius },
          wall: bellWall,
          latitude: { from: 0, to: 90 },
        },
      },
      ...arms.parts,
      ...tentacles.parts,
    ],
    connections: [placeAt<Dimension>("bell", {}, undefined, { x: 90 })],
    joints: [
      ...rims.map(({ id, angle }) => ({
        id,
        kind: "slider" as const,
        at: {
          part: null,
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: -Math.cos(angle), y: -Math.sin(angle), z: 0 },
          },
        },
        travel: inward,
        carries: [],
        rides: null,
      })),
      ...tentacles.joints,
      ...arms.joints,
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
      couplings: rims.map(({ id }) => ({
        type: "table" as const,
        id: `${id}#contraction`,
        leader: { of: "contraction" },
        follower: { of: id },
        rows: [
          { leader: 0, follower: 0 },
          { leader: 1, follower: inward },
        ],
      })),
    },
    outputs: (["x", "z"] as const).map((axis) => ({
      channel: "contraction",
      factor: -made.pulse,
      to: { type: "scale" as const, part: "bell", axis },
    })),
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
}
type Dimension = AutoMovieArchetypeJellyfish.Dimension;

type Affordance = AutoMovieArchetypeJellyfish.Affordance;
