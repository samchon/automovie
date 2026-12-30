import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { scaled } from "../authored-measures/scaled";
import { dressModel } from "../detail-forms/dressModel";
import { turnedForm } from "../detail-forms/turnedForm";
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
  const angle = scaled({
    operator: "/", left: 360, right: made.tentacles,
  } as const, { dimension: "{limb.previous}" } as const);
  const threads: IRadialLimbs<Dimension> = {
    count: { name: "tentacles", value: made.tentacles, least: 0, most: MOST_COPIES, reason: "A bell can lack tentacles." },
    links: { name: "tentacleLinks", value: made.tentacleLinks, least: 1, most: MOST_COPIES, reason: "A tentacle needs a link." },
    names: [{ part: "thread{limb}", joint: "tentacle{limb}", rides: "margin{limb}" }],
    attachment: {
      fits: [{ parts: ["bell", "thread{limb}"], depth: scaled(made.tentacleRadius, bellWall) }],
      joints: [{
        id: "margin{limb}",
        kind: "slider",
        at: {
          part: null,
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: {
              x: scaled(-1, { function: "cos", of: angle }),
              y: scaled(-1, { function: "sin", of: angle }),
              z: 0,
            },
          },
        },
        travel: inward,
        carries: [],
        rides: null,
      }],
      rig: {
        couplings: [{
          type: "table",
          id: "margin{limb}#contraction",
          leader: { of: "contraction" },
          follower: { of: "margin{limb}" },
          rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: inward }],
        }],
      },
    },
    radius: scaled(made.tentacleRadius, bellWall),
    root: { along: 0, out: margin },
    tip: {
      along: scaled(-1, tentacleLength),
      out: scaled(made.tentacleSpread, radius),
    },
    limits: {},
    color: colors.tentacles,
  };
  const oral: IRadialLimbs<Dimension> = {
    count: { name: "arms", value: made.arms, least: 0, most: MOST_COPIES, reason: "The animal can lack arms." },
    links: { name: "armLinks", value: made.armLinks, least: 1, most: MOST_COPIES, reason: "An arm needs a link." },
    names: [{ part: "mouthArm{limb}", joint: "arm{limb}" }],
    radius: scaled(made.armRadius, bellWall),
    root: {
      along: scaled(made.armHeight, bellHeight),
      out: scaled(made.armRoot, radius),
    },
    tip: {
      along: scaled(scaled<never>(-1, made.armLength), tentacleLength),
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
      fixed: { ...fixed, arms: made.arms, armLinks: made.armLinks, tentacles: made.tentacles, tentacleLinks: made.tentacleLinks },
      limits: {
        ...authoredLimits(JELLYFISH_UNITS, {
          bellDiameter: "The bell is round.",
          bellHeight: "The bell is domed.",
          bellWall: "The bell is made of jelly.",
          tentacleLength: "The tentacles trail.",
          mass: "The animal weighs something.",
        }),
        arms: countLimit<Dimension>(0, "The animal can lack arms.", MOST_COPIES),
        armLinks: countLimit<Dimension>(1, "An arm needs a link.", MOST_COPIES),
        tentacles: countLimit<Dimension>(0, "A bell can lack tentacles.", MOST_COPIES),
        tentacleLinks: countLimit<Dimension>(1, "A tentacle needs a link.", MOST_COPIES),
      },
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
    ],
    connections: [placeAt<Dimension>("bell", {}, undefined, { x: 90 })],
    groups: [arms, tentacles],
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
  // The bell changes shape during a pulse. Keep that surface intact. The
  // oral arms have a gathered waist inside each rounded link's envelope.
  return dressModel(model, detail, [
    [
      /^mouthArm/,
      turnedForm([
        [0, 0],
        [0.5, 0, 0.134],
        [0.866, 0, 0.5],
        [1, 0, 1],
        [0.82, 0.5],
        [1, 1, -1],
        [0.866, 1, -0.5],
        [0.5, 1, -0.134],
        [0, 1],
      ]),
    ],
  ]);
}

type Dimension = AutoMovieArchetypeJellyfish.DrawKey;

type Affordance = AutoMovieArchetypeJellyfish.Affordance;
