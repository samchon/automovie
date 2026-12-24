import { MOUNTED_FIXTURE_INPUTS } from "./internal/MOUNTED_FIXTURE_INPUTS";
import { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

const { FOOT, INCH } = AutoMovieArchetypeUnits;

/**
 * As many 7/8 in bars at 4 in centres as fit the cell's width, the first bar's
 * section and then one 4 in centre per further bar: Illinois 720.160's 2 ft 4 in
 * door takes 7 and 8 ft takes 24.
 */
function bars(last: number): readonly IArchetypePromise[] {
  return [
    {
      name: `the ${last} bars stand 4 in apart`,
      read: {
        type: "distance",
        from: { site: "bar1" },
        to: { site: `bar${last}` },
        along: "x",
      },
      equals: (last - 1) * 4 * INCH,
      within: 1e-3,
    },
    {
      name: "the bars are centred across the cell",
      read: {
        type: "distance",
        from: { at: { x: 0 } },
        to: { site: "bar1" },
        along: "x",
      },
      equals: {
        read: {
          type: "distance",
          from: { site: "bar1" },
          to: { site: `bar${last}` },
          along: "x",
        },
        times: -0.5,
      },
      within: 1e-3,
    },
  ];
}

/** The facts that make each cell front right beyond what every model keeps. */
export const cellFrontCases: Readonly<Record<string, IArchetypeCase>> = {
  "cell-front-door": {
    create: () =>
      AutoMovieArchetypeCellFront.create(
        {
          location: {
            file: "src/executable/cases/cellFrontCases.ts",
            line: 50,
            column: 7,
          },
          width: 28 * INCH,
          ...MOUNTED_FIXTURE_INPUTS.cellFront,
        },
        3,
      ),
    promises: bars(7),
  },
  "cell-front-wide": {
    create: () =>
      AutoMovieArchetypeCellFront.create(
        {
          location: {
            file: "src/executable/cases/cellFrontCases.ts",
            line: 54,
            column: 7,
          },
          width: 8 * FOOT,
          ...MOUNTED_FIXTURE_INPUTS.cellFront,
        },
        3,
      ),
    promises: bars(24),
  },
  "cell-front-reference": {
    create: () =>
      AutoMovieArchetypeCellFront.create(
        {
          location: {
            file: "src/executable/cases/cellFrontCases.ts",
            line: 59,
            column: 7,
          },
          ...AutoMovieArchetypeCellFront.REFERENCE,
          ...MOUNTED_FIXTURE_INPUTS.cellFront,
        },
        3,
      ),
    promises: [
      {
        name: "the grille's bars stand 8 ft tall",
        read: { type: "extent", along: "y" },
        equals: 8 * FOOT,
        within: 1e-3,
      },
      {
        name: "a bar is 7/8 in across",
        read: { type: "extent", parts: ["bar-1"], along: "x" },
        equals: (7 / 8) * INCH,
        within: 1e-3,
      },
      {
        name: "a bar's grip runs its 8 ft",
        read: { type: "size", site: "bar7", of: "length" },
        equals: 8 * FOOT,
        within: 1e-3,
      },
      {
        name: "neighbouring bars stand 4 in apart",
        read: {
          type: "distance",
          from: { site: "bar1" },
          to: { site: "bar2" },
          along: "x",
        },
        equals: 4 * INCH,
        within: 1e-3,
      },
    ],
  },
  "cell-front-specimen": {
    create: () => specimen(),
    promises: [
      {
        name: "nine bars of a measured grille stand 0.15 m apart",
        read: {
          type: "distance",
          from: { site: "bar1" },
          to: { site: "bar9" },
          along: "x",
        },
        equals: 8 * 0.15,
        within: 1e-3,
      },
      {
        name: "a measured grille stands as high as its author says",
        read: { type: "extent", along: "y" },
        equals: 2.2,
        within: 1e-3,
      },
      {
        name: "a flat bar is as wide as its author says",
        read: { type: "extent", parts: ["flat-1"], along: "y" },
        equals: 0.06,
        within: 1e-3,
      },
    ],
  },
  "cell-front-one-bar": {
    create: () => specimen({ width: 0.16 }),
    refused: "at least two bars",
  },
  "cell-front-bars-that-meet": {
    create: () => specimen({ spacing: 0.03 }),
    refused: "Neighbouring bars stand apart.",
  },
  "cell-front-flats-that-meet": {
    create: () => specimen({ brace: 0.05 }),
    refused: "Neighbouring flat bars lie apart.",
  },
  "cell-front-without-a-brace": {
    create: () => specimen({ brace: 2.5 }),
    refused: "A flat bar braces the grille below the ceiling.",
  },
};

/** An old grille its author measured, with some of its measures changed. */
function specimen(
  change: Partial<Record<AutoMovieArchetypeCellFront.Dimension, number>> = {},
) {
  return AutoMovieArchetypeCellFront.create({
    location: { file: "src/executable/cases/cellFrontCases.ts", line: 175, column: 10 },
    source: "specimen",
    width: 1.3,
    height: 2.2,
    diameter: 0.03,
    spacing: 0.15,
    brace: 0.5,
    flat: 0.008,
    flatWidth: 0.06,
    mass: 12,
    ...change,
  });
}
