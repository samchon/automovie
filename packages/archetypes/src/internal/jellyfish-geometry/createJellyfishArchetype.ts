import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { roundSection } from "../container-geometry/roundSection";
import { placeAt } from "../device-parts/placeAt";
import type { IRadialLimbs } from "../jointed-legs/IRadialLimbs";
import { declareRadialLimbs } from "../jointed-legs/declareRadialLimbs";
import { JELLYFISH_BUILD } from "./JELLYFISH_BUILD";
import { JELLYFISH_COLORS } from "./JELLYFISH_COLORS";
import { JELLYFISH_UNITS } from "./JELLYFISH_UNITS";

/**
 * A domed bell with trailing tentacles and mouth arms.
 *
 * The channel `contraction` carries the bell from its open to its closed form,
 * narrower and higher with a wall as thick as before, and its slides carry the
 * tentacles' roots inward with the margin.
 */
export function createJellyfishArchetype(
  params: AutoMovieArchetypeJellyfish.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, id, build, colors: own, detail, ...fixed } = params;
  const made = { ...JELLYFISH_BUILD, ...build };
  const colors = { ...JELLYFISH_COLORS, ...own };
  const bellHeight = { dimension: "bellHeight" } as const;
  const bellWall = { dimension: "bellWall" } as const;
  const tentacleLength = { dimension: "tentacleLength" } as const;
  const radius = scaled<Dimension>(0.5, { dimension: "bellDiameter" });
  // From the middle of the bell's wall.
  const margin = difference(radius, scaled(0.5, bellWall));
  const inward = scaled(made.pulse, margin);
  const bell = (
    out: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    height: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ) =>
    ({
      type: "dome",
      radii: { x: out, y: height, z: out },
      wall: bellWall,
      latitude: { from: 0, to: 90 },
    }) as const;
  const rims = Array.from({ length: made.tentacles }, (_, index) => ({
    id: `margin${index + 1}` as const,
    angle: (360 / made.tentacles) * index,
  }));
  const threads: IRadialLimbs<Dimension, Affordance> = {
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
    color: colors.tentacles,
  };
  const oral: IRadialLimbs<Dimension, Affordance> = {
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
    color: colors.arms,
  };
  const tentacles = declareRadialLimbs(threads);
  const arms = declareRadialLimbs(oral);
  const model: IAutoMovieModelDeclaration<Affordance, Dimension> = {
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
        roughness: 0.8,
        color: colors.bell,
        opacity: made.opacity,
        shape: bell(radius, bellHeight),
      },
      ...arms.parts,
      ...tentacles.parts,
    ],
    connections: [placeAt<Dimension>("bell", {}, undefined, { x: 90 })],
    fits: [
      ...tentacles.fits,
      ...arms.fits,
      {
        parts: [
          "bell",
          ...Array.from({ length: made.tentacles }, (_, i) => `thread${i + 1}`),
        ],
        depth: scaled(made.tentacleRadius, bellWall),
      },
    ],
    joints: [
      ...rims.map(({ id, angle }) => ({
        id,
        kind: "slider" as const,
        at: {
          part: null,
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: {
              x: scaled<Dimension>(-1, { function: "cos", of: angle }),
              y: scaled<Dimension>(-1, { function: "sin", of: angle }),
              z: 0,
            },
          },
        },
        travel: inward,
        carries: [],
        rides: null,
      })),
      ...tentacles.joints,
      ...arms.joints,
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
    formings: [
      {
        id: "closes",
        part: "bell",
        by: { of: "contraction" },
        rows: [
          { at: 0 },
          {
            at: 1,
            shape: bell(difference(radius, inward), scaled(made.rise, bellHeight)),
          },
        ],
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "skin",
      acoustic: "soft",
    },
  };
  if (detail !== "high") return model;
  // The bell changes shape. Only the rigid links have local drawings.
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [
      ...drawLinks(oral, arms.parts),
      ...drawLinks(threads, tentacles.parts),
    ],
  });
}

/** One profile for the equal links in each family of limbs. */
function drawLinks(
  { root, tip, links, radius }: IRadialLimbs<Dimension, Affordance>,
  parts: readonly { readonly id: string }[],
) {
  if (parts.length === 0) return [];
  const span = difference(tip.out, root.out);
  const reach = difference(tip.along, root.along);
  const half = scaled<Dimension>(0.5 / links, {
    function: "sqrt",
    of: sum(
      { operator: "*", left: span, right: span },
      { operator: "*", left: reach, right: reach },
    ),
  });
  const end = sum(half, radius);
  const form = Sketch.loft([
    Sketch.section(scaled(-1, end), [{ point: [0, 0] }]),
    roundSection(scaled(-1, half), radius),
    roundSection<Dimension>(0, scaled(Math.SQRT1_2, radius)),
    roundSection(half, radius),
    Sketch.section(end, [{ point: [0, 0] }]),
  ]);
  return parts.map(({ id }) => ({ part: id, form }));
}
type Dimension = AutoMovieArchetypeJellyfish.Dimension;

type Affordance = AutoMovieArchetypeJellyfish.Affordance;
