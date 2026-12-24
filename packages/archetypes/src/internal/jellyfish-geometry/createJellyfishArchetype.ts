import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { placeAt } from "../device-parts/placeAt";
import { declareRadialLimbs } from "../jointed-legs/declareRadialLimbs";
import { JELLYFISH_BUILD } from "./JELLYFISH_BUILD";
import { JELLYFISH_UNITS } from "./JELLYFISH_UNITS";

type Dimension = AutoMovieArchetypeJellyfish.Dimension;
type Affordance = AutoMovieArchetypeJellyfish.Affordance;

/**
 * A domed bell with trailing tentacles and mouth arms.
 *
 * @todo Waits for an engine function that deforms a closed soft shell by a
 *   declared strain. Then the bell's wall closes at its margin with each pulse,
 *   in place of the rigid dome.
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
  const tentacles = declareRadialLimbs<Dimension, Affordance>({
    count: made.tentacles,
    links: made.tentacleLinks,
    part: (index) => `thread${index + 1}`,
    joint: (index) => `tentacle${index + 1}`,
    radius: scaled(made.tentacleRadius, bellWall),
    // From the middle of the bell's wall.
    root: { along: 0, out: difference(radius, scaled(0.5, bellWall)) },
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
          latitudes: 6,
          longitudes: 24,
        },
      },
      ...arms.parts,
      ...tentacles.parts,
    ],
    connections: [placeAt<Dimension>("bell", {}, undefined, { x: 90 })],
    joints: [...tentacles.joints, ...arms.joints],
    entity: { effectors: [] },
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
}
