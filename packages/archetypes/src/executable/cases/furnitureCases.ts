import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { LOAD_INPUTS } from "./internal/LOAD_INPUTS";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBarrel } from "../../models/furniture/AutoMovieArchetypeBarrel";
import { AutoMovieArchetypeBookcase } from "../../models/furniture/AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";
import { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";
import { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";
import { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";
import { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";
import { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { liesOn } from "./internal/liesOn";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { standsOnFloor } from "./internal/standsOnFloor";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const POUND: number = AutoMovieArchetypeUnits.POUND;

/** A barrel is held by two hands at the ends of its top rim and stacked on its top. */
function barrelHandling(): IArchetypePromise[] {
  return [
    {
      name: "the left hold sits at the +X end of the top rim",
      read: {
        type: "distance",
        from: { parts: null, align: { x: "max", y: "max", z: "center" } },
        to: { site: "left" },
      },
      equals: 0,
      within: 1e-3,
    },
    {
      name: "the right hold sits at the -X end of the top rim",
      read: {
        type: "distance",
        from: { parts: null, align: { x: "min", y: "max", z: "center" } },
        to: { site: "right" },
      },
      equals: 0,
      within: 1e-3,
    },
    {
      name: "the left hold faces out along +X",
      read: {
        type: "angle",
        from: { site: "left", axis: "y" },
        to: "x",
      },
      equals: 0,
      within: 1e-4,
    },
    {
      name: "the right hold faces out along -X",
      read: {
        type: "angle",
        from: { site: "right", axis: "y" },
        to: "x",
      },
      equals: 180,
      within: 1e-4,
    },
    {
      name: "the stacking site lies on the top, inside the rim",
      read: {
        type: "distance",
        from: { parts: null, align: { y: "max" } },
        to: { site: "top" },
        along: "y",
      },
      equals: 0,
      within: 1e-3,
    },
    {
      name: "the stacking site is centred over the barrel",
      read: {
        type: "distance",
        from: { parts: null, align: { x: "center" } },
        to: { site: "top" },
        along: "x",
      },
      equals: 0,
      within: 1e-3,
    },
  ];
}

/** The six body sizes of a Lyon single-tier locker, width by depth in inches. */
const lockerSizes = [
  "12x12",
  "12x15",
  "12x18",
  "15x18",
  "18x18",
  "18x21",
] as const;

/** The facts that make each furnishing right beyond what every model keeps. */
export const furnitureCases: Readonly<Record<string, IArchetypeCase>> = {
  "furniture-load-crate": {
    create: () =>
      AutoMovieArchetypeLoad.create({ location: { file: "src/executable/cases/furnitureCases.ts", line: 102, column: 7 },  ...LOAD_INPUTS.crate, load: 22.5 }),
    promises: [
      {
        name: "a crate weighs its own mass and its contents together",
        read: { type: "mass" },
        equals: 25,
        within: 1e-12,
      },
    ],
  },
  "furniture-load-empty-crate": {
    create: () => AutoMovieArchetypeLoad.create({ location: { file: "src/executable/cases/furnitureCases.ts", line: 113, column: 19 },  ...LOAD_INPUTS.crate }),
    promises: [
      {
        name: "a crate with no contents weighs its own mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-12,
      },
    ],
  },
  "furniture-load-sack": {
    create: () => AutoMovieArchetypeLoad.create({ location: { file: "src/executable/cases/furnitureCases.ts", line: 124, column: 19 },  ...LOAD_INPUTS.sack, load: 0 }),
    promises: [
      {
        name: "a sack weighs its full 25 kg",
        read: { type: "mass" },
        equals: 25,
        within: 1e-12,
      },
    ],
  },
  "furniture-load-tote-of-the-author": {
    create: () => AutoMovieArchetypeLoad.create({
      location: { file: "src/executable/cases/furnitureCases.ts", line: 137, column: 19 },
      kind: "crate", length: 0.4, height: 0.22, depth: 0.3, mass: 1.6, load: 8,
      build: { wall: 0.005, hole: { width: 0.1, height: 0.03, drop: 0.02 } },
    }),
    promises: [
      { name: "the tote weighs itself and what it holds", read: { type: "mass" }, equals: 9.6, within: 1e-9 },
      partReaches("end-left", "x", "max", 0.2),
      partReaches("end-right", "x", "min", -0.2),
      partReaches("side-front", "z", "max", 0.15),
      partReaches("side-back", "z", "min", -0.15),
      partReaches("crate", "y", "min", 0),
      // The contents end under the holes.
      partReaches("contents", "y", "min", 0.005),
      partReaches("contents", "y", "max", 0.17),
      {
        name: "a finger under the lip passes through the end",
        read: {
          type: "crossings",
          from: { at: { x: 0.25, y: 0.185, z: 0 } },
          to: { at: { x: 0.18, y: 0.185, z: 0 } },
        },
        most: 0,
      },
      ...placedAt("left", { x: 0.2, y: 0.2, z: 0 }),
      { name: "the hold is as wide as the hole", read: { type: "size", site: "left", of: "length" }, equals: 0.1 },
      ...placedAt("top", { x: 0, y: 0.22, z: 0 }),
    ],
  },
  "furniture-load-flat-long-sack": {
    create: () => AutoMovieArchetypeLoad.create({
      location: { file: "src/executable/cases/furnitureCases.ts", line: 166, column: 19 },
      kind: "sack", length: 0.8, height: 0.12, depth: 0.5, mass: 40, edge: 0.05,
    }),
    promises: [
      partReaches("sack", "x", "max", 0.4),
      partReaches("sack", "y", "max", 0.12),
      partReaches("sack", "y", "min", 0),
      ...placedAt("left", { x: 0.4, y: 0.06, z: 0 }),
      { name: "a hand takes the whole end", read: { type: "size", site: "left", of: "length" }, equals: 0.5 },
    ],
  },
  "furniture-load-crate-lower-than-its-holes": {
    create: () => AutoMovieArchetypeLoad.create({ location: { file: "src/executable/cases/furnitureCases.ts", line: 178, column: 19 }, ...LOAD_INPUTS.crate, height: 0.07 }),
    refused: "The grip holes lie under the top lip and over the floor.",
  },
  "furniture-bookcase": {
    create: () =>
      AutoMovieArchetypeBookcase.create(
        {
          location: {
            file: "src/executable/cases/furnitureCases.ts",
            line: 138,
            column: 7,
          },
          ...FURNITURE_INPUTS.storage.bookcase,
        },
        4,
      ),
    promises: [
      liesOn("shelf-1", "plinth"),
      ...[2, 3, 4].map(
        (k: number): IArchetypePromise => ({
          name: `shelf ${k + 1} stands as far over shelf ${k} as the second over the first`,
          read: {
            type: "distance",
            from: { site: `shelf${k}` },
            to: { site: `shelf${k + 1}` },
            along: "y",
          },
          equals: {
            read: {
              type: "distance",
              from: { site: "shelf1" },
              to: { site: "shelf2" },
              along: "y",
            },
          },
          within: 1e-9,
        }),
      ),
      {
        name: "the roof stands as far over the highest shelf as that over the next",
        read: { type: "gap", from: ["shelf-5"], to: ["roof"] },
        equals: { read: { type: "gap", from: ["shelf-4"], to: ["shelf-5"] } },
        within: 1e-6,
      },
      ...[1, 2, 3, 4, 5].flatMap((k: number): IArchetypePromise[] => [
        {
          name: `shelf ${k} lies inside the left side`,
          read: {
            type: "distance",
            from: { site: `shelf${k}` },
            to: { parts: ["side-left"], align: { x: "min" } },
            along: "x",
          },
          least: 0,
        },
        {
          name: `shelf ${k} lies inside the right side`,
          read: {
            type: "distance",
            from: { parts: ["side-right"], align: { x: "max" } },
            to: { site: `shelf${k}` },
            along: "x",
          },
          least: 0,
        },
      ]),
    ],
  },
  "furniture-barrel-steel-drum": {
    create: () => AutoMovieArchetypeBarrel.create({ location: { file: "src/executable/cases/furnitureCases.ts", line: 186, column: 19 },  ...LOAD_INPUTS.steelDrum }, 3),
    promises: [
      ...barrelHandling(),
      {
        name: "a steel drum is 22.5 in across (Pipeline Packaging)",
        read: { type: "extent", along: "x" },
        equals: 22.5 * INCH,
        within: 1e-9,
      },
      {
        name: "a steel drum stands between 34.75 and 35.25 in (Pipeline Packaging DWG20459, DWG20443)",
        read: { type: "extent", along: "y" },
        least: 34.75 * INCH - 1e-9,
        most: 35.25 * INCH + 1e-9,
      },
      {
        name: "a steel drum weighs between 38.4 and 43 lb (Pipeline Packaging DWG20459, DWG20443)",
        read: { type: "mass" },
        least: 38.4 * POUND - 1e-9,
        most: 43 * POUND + 1e-9,
      },
    ],
  },
  "furniture-barrel-keg": {
    create: () => AutoMovieArchetypeBarrel.create({ location: { file: "src/executable/cases/furnitureCases.ts", line: 210, column: 19 },  ...LOAD_INPUTS.keg }, 3),
    promises: [
      ...barrelHandling(),
      {
        name: "a 50 L DIN keg is 381 +/- 2 mm across (KegLand)",
        read: { type: "extent", along: "x" },
        least: 0.379,
        most: 0.383,
      },
      {
        name: "a 50 L DIN keg is 600 +/- 3 mm tall (KegLand)",
        read: { type: "extent", along: "y" },
        least: 0.597,
        most: 0.603,
      },
    ],
  },
  "furniture-barrel-half-full-pail": {
    create: () => AutoMovieArchetypeBarrel.create({
      location: { file: "src/executable/cases/furnitureCases.ts", line: 300, column: 19 },
      kind: "steelDrum", sizes: "specimen", diameter: 0.3, height: 0.36, mass: 1.5, wall: 0.0005,
      contents: { mass: 12, depth: 0.17 },
    }),
    promises: [
      ...barrelHandling(),
      { name: "the pail weighs itself and what it holds", read: { type: "mass" }, equals: 13.5, within: 1e-9 },
      partReaches("steelDrum", "x", "max", 0.15),
      partReaches("contents", "y", "min", 0.0005),
      partReaches("contents", "y", "max", 0.1705),
    ],
  },
  "furniture-barrel-overfilled": {
    create: () => AutoMovieArchetypeBarrel.create({ location: { file: "src/executable/cases/furnitureCases.ts", line: 314, column: 19 }, ...LOAD_INPUTS.keg, contents: { mass: 50, depth: 0.7 } }, 3),
    refused: true,
  },
  "furniture-safe-right-hinge": {
    create: () =>
      AutoMovieArchetypeSafe.create({
        location: {
          file: "src/executable/cases/furnitureCases.ts",
          line: 244,
          column: 7,
        },
        hinge: "right",
      }),
    promises: [
      {
        name: "the door fills the opening up to the left stile",
        read: {
          type: "distance",
          from: { parts: ["door"], align: { x: "max" } },
          to: { parts: ["stile-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the door fills the opening up to the right stile",
        read: {
          type: "distance",
          from: { parts: ["stile-right"], align: { x: "max" } },
          to: { parts: ["door"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "a hinge on the right hangs the door's site on the +X side of the opening",
        read: {
          type: "distance",
          from: { parts: ["door"], align: { x: "center" } },
          to: { site: "door" },
          along: "x",
        },
        least: 0,
      },
      {
        name: "the door's site stands at the front of the body, 26 in deep (AMSEC BFX6030)",
        read: {
          type: "distance",
          from: { parts: null, align: { z: "min" } },
          to: { site: "door" },
          along: "z",
        },
        equals: 26 * INCH,
        within: 1e-9,
      },
      {
        name: "the safe weighs 1081 lb (AMSEC BFX6030)",
        read: { type: "mass" },
        equals: 1081 * POUND,
        within: 1e-9,
      },
    ],
  },
  "furniture-safe-left-hinge": {
    create: () =>
      AutoMovieArchetypeSafe.create({
        location: {
          file: "src/executable/cases/furnitureCases.ts",
          line: 303,
          column: 7,
        },
        hinge: "left",
      }),
    promises: [
      {
        name: "the door fills the opening up to the left stile",
        read: {
          type: "distance",
          from: { parts: ["door"], align: { x: "max" } },
          to: { parts: ["stile-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "a hinge on the left hangs the door's site on the -X side of the opening",
        read: {
          type: "distance",
          from: { parts: ["door"], align: { x: "center" } },
          to: { site: "door" },
          along: "x",
        },
        most: 0,
      },
    ],
  },
  ...Object.fromEntries(
    (
      [
        ["PW/SC482", 48, 170],
        ["PW/SC702", 70, 190],
      ] as const
    ).map(([model, inches, pounds]): [string, IArchetypeCase] => [
      `furniture-showcase-${model.replace("/", "-")}`,
      {
        create: () =>
          AutoMovieArchetypeShowcase.create({
            location: {
              file: "src/executable/cases/furnitureCases.ts",
              line: 342,
              column: 11,
            },
            model,
          }),
        promises: [
          {
            name: `the ${model} case is ${inches} in wide`,
            read: { type: "extent", along: "x" },
            equals: inches * INCH,
            within: 1e-9,
          },
          {
            name: `the ${model} case is 38 in tall`,
            read: { type: "extent", along: "y" },
            equals: 38 * INCH,
            within: 1e-9,
          },
          {
            name: `the ${model} case is 20 in deep`,
            read: { type: "extent", along: "z" },
            equals: 20 * INCH,
            within: 1e-9,
          },
          {
            name: `the ${model} counter edge runs along the top front`,
            read: {
              type: "distance",
              from: { parts: ["top"], align: { x: "center", y: "max", z: "max" } },
              to: { site: "edge" },
            },
            equals: 0,
            within: 1e-9,
          },
          {
            name: `the ${model} weighs ${pounds} lb`,
            read: { type: "mass" },
            equals: pounds * POUND,
            within: 1e-9,
          },
        ],
      } satisfies IArchetypeCase,
    ]),
  ),
  "furniture-storage-filing-cabinet": {
    create: () =>
      AutoMovieArchetypeStorage.create(
        {
          location: {
            file: "src/executable/cases/furnitureCases.ts",
            line: 396,
            column: 7,
          },
          kind: "filingCabinet",
          ...FURNITURE_INPUTS.storage.filingCabinet,
        },
        4,
      ),
    promises: [
      {
        name: "the four drawers stand at the middles of four equal bays",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { site: "drawer1" },
          along: "y",
        },
        equals: { read: { type: "extent", along: "y" }, times: 1 / 8 },
        within: 1e-3,
      },
      ...[1, 2, 3].map(
        (k: number): IArchetypePromise => ({
          name: `drawer ${k + 1} stands one quarter of the height over drawer ${k}`,
          read: {
            type: "distance",
            from: { site: `drawer${k}` },
            to: { site: `drawer${k + 1}` },
            along: "y",
          },
          equals: { read: { type: "extent", along: "y" }, times: 1 / 4 },
          within: 1e-3,
        }),
      ),
      ...[1, 2, 3, 4].map(
        (k: number): IArchetypePromise => ({
          name: `drawer ${k} comes out by the 23 1/2 in filing length (HON 510)`,
          read: { type: "size", site: `drawer${k}`, of: "travel" },
          equals: 23.5 * INCH,
          within: 1e-3,
        }),
      ),
    ],
  },
  "furniture-storage-filing-cabinet-drawn": {
    create: () =>
      AutoMovieArchetypeStorage.create(
        {
          location: {
            file: "src/executable/cases/furnitureCases.ts",
            line: 438,
            column: 7,
          },
          kind: "filingCabinet",
          ...FURNITURE_INPUTS.storage.filingCabinet,
        },
        4,
      ),
    state: {
      drawer1: 23.5 * INCH,
      drawer2: 23.5 * INCH,
      drawer3: 23.5 * INCH,
      drawer4: 23.5 * INCH,
    },
    promises: [1, 2, 3, 4].flatMap((k: number): IArchetypePromise[] => [
      {
        name: `drawn, front ${k} stands one filing length out of the cabinet`,
        read: {
          type: "distance",
          from: { parts: ["side-left"], align: { z: "max" } },
          to: { parts: [`front-${k}`], align: { z: "min" } },
          along: "z",
        },
        equals: 23.5 * INCH,
        within: 1e-6,
      },
      ...(
        [
          ["track", "slide"],
          ["slide", "runner"],
        ] as const
      ).map(
        ([held, drawn]): IArchetypePromise => ({
          name: `drawn, the ${drawn} of drawer ${k} still laps its ${held} by a third of its length`,
          read: {
            type: "distance",
            from: { parts: [`${drawn}Left-${k}`], align: { z: "min" } },
            to: { parts: [`${held}Left-${k}`], align: { z: "max" } },
            along: "z",
          },
          least: 0.195,
        }),
      ),
    ]),
  },
  ...Object.fromEntries(
    lockerSizes.map((model): [string, IArchetypeCase] => {
      const [width, depth] = model.split("x").map(Number) as [number, number];
      return [
        `furniture-locker-${model}`,
        {
          create: () =>
            AutoMovieArchetypeStorage.create(
              {
                location: {
                  file: "src/executable/cases/furnitureCases.ts",
                  line: 472,
                  column: 13,
                },
                kind: "locker",
                model,
                ...FURNITURE_INPUTS.storage.locker,
              },
              4,
            ),
          promises: [
            {
              name: `a ${model} locker is ${width} in wide (Lyon 5042)`,
              read: { type: "extent", along: "x" },
              equals: width * INCH,
              within: 1e-9,
            },
            {
              name: `a ${model} locker is ${depth} in deep (Lyon 5042)`,
              read: { type: "extent", parts: ["back", "door"], along: "z" },
              equals: depth * INCH,
              within: 1e-9,
            },
            {
              name: "the door starts at the legs' top, 6 in over the floor",
              read: {
                type: "distance",
                from: { at: { y: 0 } },
                to: { parts: ["door"], align: { y: "min" } },
                along: "y",
              },
              equals: 6 * INCH,
              within: 1e-9,
            },
            {
              name: "the hat shelf stands 48 in over the legs",
              read: {
                type: "distance",
                from: { parts: ["door"], align: { y: "min" } },
                to: { site: "shelf1" },
                along: "y",
              },
              equals: 48 * INCH,
              within: 1e-9,
            },
            {
              name: "the locker stands 6 + 72 in tall on its legs (Lyon 5042)",
              read: { type: "extent", along: "y" },
              equals: 78 * INCH,
              within: 1e-9,
            },
          ],
        } satisfies IArchetypeCase,
      ];
    }),
  ),
  "furniture-console": {
    create: () =>
      AutoMovieArchetypeConsole.create(
        {
          location: {
            file: "src/executable/cases/furnitureCases.ts",
            line: 530,
            column: 7,
          },
          mass: 85,
        },
        2,
      ),
    promises: [
      {
        name: "the work surface stands against the equipment bay's front",
        read: {
          type: "distance",
          from: { parts: ["equipment"], align: { z: "max" } },
          to: { parts: ["surface"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the work surface stands at the console's height",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["surface"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the equipment bay is as high as the work surface",
        read: {
          type: "distance",
          from: { parts: ["surface"], align: { y: "max" } },
          to: { parts: ["equipment"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the panels stand on the floor",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["panel-left", "panel-right"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the left panel holds up the surface from its underside",
        read: {
          type: "distance",
          from: { parts: ["panel-left"], align: { y: "max" } },
          to: { parts: ["surface"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the right panel holds up the surface from its underside",
        read: {
          type: "distance",
          from: { parts: ["panel-right"], align: { y: "max" } },
          to: { parts: ["surface"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the panels' outer faces are the console's width apart",
        read: {
          type: "extent",
          parts: ["panel-left", "panel-right"],
          along: "x",
        },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the operator's edge lies on the surface's front",
        read: {
          type: "distance",
          from: { parts: ["surface"], align: { y: "max", z: "max" } },
          to: { site: "edge" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "furniture-lectern": {
    create: () =>
      AutoMovieArchetypeLectern.create(
        {
          location: {
            file: "src/executable/cases/furnitureCases.ts",
            line: 625,
            column: 7,
          },
          mass: 22.5,
        },
        2,
      ),
    promises: [
      {
        name: "the reading plane runs from the front ledge to the top site",
        read: {
          type: "angle",
          from: { from: { site: "front" }, to: { site: "top" } },
          to: { site: "top", axis: "y" },
        },
        equals: 90,
        within: 1e-6,
      },
      {
        name: "the front ledge is the cabinet's top front edge",
        read: {
          type: "distance",
          from: { parts: ["cabinet"], align: { y: "max", z: "max" } },
          to: { site: "front" },
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the reading plane reaches the full height at the back",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["surface"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-3,
      },
    ],
  },
  "furniture-high-chair": {
    create: () =>
      AutoMovieArchetypeHighChair.create(
        {
          location: {
            file: "src/executable/cases/furnitureCases.ts",
            line: 672,
            column: 7,
          },
          mass: 3.25,
        },
        2,
      ),
    promises: [
      standsOnFloor("leg-"),
      {
        name: "the seat contact is at the middle of the seat's front edge, at the seat height",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { site: "seat" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "seatHeight" } },
        within: 1e-9,
      },
      {
        name: "the seat contact faces up",
        read: { type: "angle", from: { site: "seat", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the shell tops the seat height",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["seat"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "seatHeight" } },
        within: 1e-9,
      },
      {
        name: "the back stands up from the seat to the full height",
        read: {
          type: "distance",
          from: { parts: ["seat"], align: { y: "max" } },
          to: { parts: ["back"], align: { y: "max" } },
          along: "y",
        },
        equals: {
          read: { type: "extent", parts: ["back"], along: "y" },
        },
        within: 1e-9,
      },
      {
        name: "the back stands behind the seat",
        read: {
          type: "distance",
          from: { parts: ["back"], align: { z: "max" } },
          to: { parts: ["seat"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "each leg ends inside the footprint's width",
        each: "leg-",
        read: {
          type: "distance",
          from: { at: { x: 0 } },
          to: { parts: ["$"], align: { x: "max" } },
          along: "x",
        },
        most: { read: { type: "dimension", id: "width" }, times: 0.5 },
        within: 1e-9,
      },
      liesOn("back", "seat"),
    ],
  },
};
