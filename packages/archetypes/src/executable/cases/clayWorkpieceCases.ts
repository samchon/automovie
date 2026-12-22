import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { spanPromise } from "./internal/spanPromise";

const { mound, vessel } = AutoMovieArchetypeClayWorkpiece.REFERENCE;
const FILE = "src/executable/cases/clayWorkpieceCases.ts";

type Changes = Partial<
  Record<AutoMovieArchetypeClayWorkpiece.Dimension, number>
>;

const lump = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeClayWorkpiece.create({
    location: { file: FILE, line: 19, column: 3 },
    kind: "mound",
    ...mound,
    ...changes,
  });

const pot = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeClayWorkpiece.create({
    location: { file: FILE, line: 27, column: 3 },
    kind: "vessel",
    ...vessel,
    ...changes,
  });

const refuse = (create: () => IAutoMovieModelDeclaration): IArchetypeCase => ({
  create,
  refused: true,
});

/** The sites the hands press lie on the clay's widest place on both sides. */
const pressed = (part: string): readonly IArchetypePromise[] => [
  spanPromise("x", "bellyDiameter", [part]),
  facingPromise("outerWallLeft", "x", 0),
  facingPromise("outerWallRight", "x", 180),
  {
    name: "the hands meet the clay across its widest place",
    read: {
      type: "distance",
      from: { site: "outerWallRight" },
      to: { site: "outerWallLeft" },
      along: "x",
    },
    equals: { read: { type: "extent", along: "x", parts: [part] } },
  },
  {
    name: "the top stands its height above the wheel",
    read: {
      type: "distance",
      from: { site: "baseMount" },
      to: { site: "rimTop" },
      along: "y",
    },
    equals: { read: { type: "dimension", id: "height" } },
  },
  facingPromise("baseMount", "y", 180),
  facingPromise("rimTop", "y", 0),
];

/** What a potter's hands need of the clay. */
export const clayWorkpieceCases: Readonly<Record<string, IArchetypeCase>> = {
  "clay-workpiece-mound-rest": {
    create: () => lump(),
    promises: [RESTING_PROMISE, ...pressed("lump")],
  },
  "clay-workpiece-mound-foreign-dimension": refuse(() =>
    lump({ wallThickness: vessel.wallThickness }),
  ),
  "clay-workpiece-mound-wide-base": refuse(() => lump({ baseDiameter: 0.2 })),
  "clay-workpiece-vessel-rest": {
    create: () => pot(),
    promises: [
      RESTING_PROMISE,
      ...pressed("wall"),
      liesOn("wall", "floor"),
      facingPromise("innerRim", "x", 180),
      {
        name: "the inner fingers press the wall its thickness inside",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "innerRim" },
          along: "x",
        },
        equals: {
          read: { type: "dimension", id: "rimDiameter" },
          times: 0.5,
          plus: { read: { type: "dimension", id: "wallThickness" }, times: -1 },
        },
      },
      {
        name: "the inner fingers work just below the rim",
        read: {
          type: "distance",
          from: { site: "innerRim" },
          to: { site: "rimTop" },
          along: "y",
        },
        least: 0.003,
        most: 0.015,
      },
    ],
  },
  "clay-workpiece-vessel-solid-base": refuse(() =>
    pot({ baseDiameter: 0.015 }),
  ),
  "clay-workpiece-vessel-closed-mouth": refuse(() =>
    pot({ rimDiameter: 0.015 }),
  ),
  "clay-workpiece-vessel-wide-base": refuse(() => pot({ baseDiameter: 0.16 })),
  "clay-workpiece-vessel-wide-rim": refuse(() => pot({ rimDiameter: 0.16 })),
  "clay-workpiece-vessel-thick-floor": refuse(() =>
    pot({ floorThickness: 0.125 }),
  ),
};
