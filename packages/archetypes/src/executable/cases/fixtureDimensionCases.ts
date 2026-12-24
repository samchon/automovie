import { PLAYGROUND_INPUTS } from "./internal/PLAYGROUND_INPUTS";
import { STREET_INPUTS } from "./internal/STREET_INPUTS";
import { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { ArchetypePoint } from "./ArchetypePoint";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const FOOT: number = AutoMovieArchetypeUnits.FOOT;

/** What rounding leaves of a stated size or a placed part, metres. */
const PLACED: number = 1e-6;

/** How far the default facets of a round leave it at most, metres. */
const FACET: number = 1e-3;

const ORIGIN: ArchetypePoint = { at: {} };

/** A site stands this far from the origin along one axis. */
function stands(
  name: string,
  site: string,
  along: "x" | "y" | "z",
  equals: number,
): IArchetypePromise {
  return {
    name,
    read: { type: "distance", from: ORIGIN, to: { site }, along },
    equals,
    within: PLACED,
  };
}

/** The street furniture whose published sizes the sources measure. */
export const fixtureDimensionCases: Readonly<Record<string, IArchetypeCase>> =
  {
    "roundabout-deck-on-the-ground-refused": {
      create: () => AutoMovieArchetypeRoundabout.create({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 41, column: 21 },  ...PLAYGROUND_INPUTS.roundabout, height: 0.03 }),
      refused: "The platform turns above the ground.",
    },
    "roundabout-spindle-wider-than-its-disc-refused": {
      create: () => AutoMovieArchetypeRoundabout.create({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 45, column: 21 },  ...PLAYGROUND_INPUTS.roundabout, spindleRadius: 1.6 }),
      refused: "The spindle stands inside the platform.",
    },
    "roundabout-bars-that-meet-refused": {
      // Bars 30 mm thick, 20 mm from the axis: neighbours are 28 mm apart.
      create: () => AutoMovieArchetypeRoundabout.disc({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 50, column: 21 },  ...PLAYGROUND_INPUTS.roundabout, inboard: 1.48 }),
      refused: "enters",
    },
    "roundabout-of-six-bars": {
      create: () => AutoMovieArchetypeRoundabout.disc({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 53, column: 21 },  ...PLAYGROUND_INPUTS.roundabout, bars: 6 }),
      promises: [
        {
          name: "the sixth bar stands a sixth of a turn from the first",
          read: { type: "distance", from: { site: "bar0" }, to: { site: "bar5" } },
          equals: 1.4,
          within: PLACED,
        },
      ],
    },
    "roundabout-of-more-bars-than-fit-refused": {
      // Twelve bars 30 mm thick, 50 mm from the axis: neighbours are 26 mm apart.
      create: () => AutoMovieArchetypeRoundabout.disc({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 64, column: 21 },  ...PLAYGROUND_INPUTS.roundabout, inboard: 1.45, bars: 12 }),
      refused: "enters",
    },
    "roundabout-bars-off-the-rim-refused": {
      create: () => AutoMovieArchetypeRoundabout.disc({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 54, column: 21 },  ...PLAYGROUND_INPUTS.roundabout, inboard: 0.01 }),
      refused: "over the edge of a face of",
    },
    "roundabout-hold-below-its-bar-refused": {
      create: () => AutoMovieArchetypeRoundabout.disc({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 58, column: 21 },  ...PLAYGROUND_INPUTS.roundabout, gripLength: 0.9 }),
      refused: "A hand's hold lies on its bar.",
    },
    "roundabout-bars-close-but-apart": {
      // Bars 30 mm thick, 25 mm from the axis: neighbours are 35 mm apart.
      create: () => AutoMovieArchetypeRoundabout.disc({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 63, column: 21 },  ...PLAYGROUND_INPUTS.roundabout, inboard: 1.475 }),
      promises: [
        {
          name: "neighbouring bars stand apart",
          read: { type: "gap", from: ["bar0Post"], to: ["bar1Post"] },
          equals: 0.025 * Math.SQRT2 - 0.03,
          within: FACET,
        },
      ],
    },
    "bollard-reliance-stands-36-in": {
      create: () => AutoMovieArchetypeBollard.create({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 44, column: 21 },  model: "R-1007-04" }),
      promises: [
        {
          name: "it stands 36 in",
          read: { type: "extent", along: "y" },
          equals: 36 * INCH,
          within: PLACED,
        },
        stands("its top face is at the top", "top", "y", 36 * INCH),
      ],
    },
    "fire-hydrant-american-darling": {
      create: () => AutoMovieArchetypeFireHydrant.create({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 56, column: 21 },  ...STREET_INPUTS.hydrant }),
      promises: [
        {
          name: "it stands AMERICAN-Darling's 30.5 in",
          read: { type: "extent", along: "y" },
          equals: 30.5 * INCH,
          within: PLACED,
        },
        stands("its operating nut is on top", "nut", "y", 30.5 * INCH),
        stands("the pumper faces 8.84 in toward +Z", "pumper", "z", 8.84 * INCH),
        stands("the left hose faces 8.48 in toward +X", "hoseLeft", "x", 8.48 * INCH),
        stands(
          "the right hose faces 8.48 in toward -X",
          "hoseRight",
          "x",
          -8.48 * INCH,
        ),
        {
          name: "the pumper reaches beyond the barrel",
          read: { type: "extent", along: "z", parts: ["pumper"] },
          least: 1e-6,
        },
      ],
    },
    ...Object.fromEntries(
      ([18, 28] as const).map((inches): [string, IArchetypeCase] => [
        `traffic-cone-${inches}-in`,
        {
          create: () =>
            AutoMovieArchetypeTrafficCone.create({
              location: {
                file: "src/executable/cases/fixtureDimensionCases.ts",
                line: 85,
                column: 13,
              },
              baseHeight: 0.025,
              ...(inches === 18
                ? {
                    mass: 3 * AutoMovieArchetypeUnits.POUND,
                    base: (13.4 / 28) * inches * INCH,
                    foot: (9.8 / 28) * inches * INCH,
                    tip: (2.1 / 28) * inches * INCH,
                  }
                : {}),
              model: `cone ${inches} in` as AutoMovieArchetypeTrafficCone.Model,
            }),
          promises: [
            {
              name: `it stands the MUTCD's ${inches} in`,
              read: { type: "extent", along: "y" },
              equals: inches * INCH,
              within: PLACED,
            },
            {
              name: "this specimen uses the Brimar base-to-height ratio",
              read: { type: "extent", along: "x", parts: ["base"] },
              equals: (13.4 / 28) * inches * INCH,
              within: PLACED,
            },
          ],
        },
      ]),
    ),
    "lamp-post-wave": {
      create: () => AutoMovieArchetypeLampPost.create({ location: { file: "src/executable/cases/fixtureDimensionCases.ts", line: 106, column: 21 },  ...STREET_INPUTS.lampPost }),
      promises: [
        {
          name: "the shaft's top stands 12 ft above the ground",
          read: {
            type: "distance",
            from: ORIGIN,
            to: { parts: ["shaft"], align: { y: "max" } },
            along: "y",
          },
          equals: 12 * FOOT,
          within: PLACED,
        },
        {
          name: "the luminaire is Sternberg's 21 in wide",
          read: { type: "extent", along: "x", parts: ["luminaire"] },
          equals: 21 * INCH,
          within: PLACED,
        },
        {
          name: "the luminaire is Sternberg's 40 in tall",
          read: { type: "extent", along: "y", parts: ["luminaire"] },
          equals: 40 * INCH,
          within: PLACED,
        },
        {
          name: "the base is 9 1/4 in across",
          read: { type: "extent", along: "x", parts: ["base"] },
          equals: (9 + 1 / 4) * INCH,
          within: PLACED,
        },
      ],
    },
  };
