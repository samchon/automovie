import { CONTAINER_INPUTS } from "./internal/CONTAINER_INPUTS";
import { LIGHT_INPUTS } from "./internal/LIGHT_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { AutoMovieArchetypeAshtray } from "../../models/props/household/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBook } from "../../models/props/household/AutoMovieArchetypeBook";
import { AutoMovieArchetypeCandle } from "../../models/props/household/AutoMovieArchetypeCandle";
import { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the floor it is placed on. */
const ON_FLOOR: IArchetypePromise = {
  name: "the model rests on the floor",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** A standing lamp is as tall as it says, and its bulb sits at its stem's top. */
const LAMP: readonly IArchetypePromise[] = [
  ON_FLOOR,
  {
    name: "the lamp is as tall as its overall height",
    read: { type: "extent", along: "y" },
    equals: { read: { type: "dimension", id: "overall" } },
    within: 1e-9,
  },
  {
    name: "the light socket is at the top of the stem",
    read: {
      type: "distance",
      from: { at: {} },
      to: { site: "light" },
      along: "y",
    },
    equals: { read: { type: "dimension", id: "stem" } },
    within: 1e-9,
  },
];

/** The facts that make each carried or household object right. */
export const householdCases: Readonly<Record<string, IArchetypeCase>> = {
  "household-suitcase-cabin": {
    create: () =>
      AutoMovieArchetypeBag.create({
        location: {
          file: "src/executable/cases/householdCases.ts",
          line: 49,
          column: 7,
        },
        ...CONTAINER_INPUTS.bag.suitcase,
        model: "lufthansa",
        pull: "pull100",
      }),
    promises: [
      ON_FLOOR,
      {
        name: "the Lufthansa cabin case is 55 cm high",
        read: { type: "extent", parts: ["body"], along: "y" },
        equals: 0.55,
        within: 1e-9,
      },
      {
        name: "it is 40 cm wide",
        read: { type: "extent", parts: ["body"], along: "x" },
        equals: 0.4,
        within: 1e-9,
      },
      {
        name: "it is 23 cm deep",
        read: { type: "extent", parts: ["body", "lid"], along: "z" },
        equals: 0.23,
        within: 1e-9,
      },
      {
        name: "a hand has 5 cm clear under the top handle",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { y: "max" } },
          to: { parts: ["handle"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.05,
        within: 1e-9,
      },
      {
        name: "the top handle is 11.5 cm long",
        read: {
          type: "distance",
          from: { site: "handle-left" },
          to: { site: "handle-right" },
        },
        equals: 0.115,
        within: 1e-9,
      },
    ],
  },
  "household-suitcase-drawn-out": {
    create: () =>
      AutoMovieArchetypeBag.create({
        location: {
          file: "src/executable/cases/householdCases.ts",
          line: 91,
          column: 7,
        },
        ...CONTAINER_INPUTS.bag.suitcase,
        model: "lufthansa",
        pull: "pull100",
      }),
    // The pull height less the 55 cm case and the retracted bar's 2 cm, held a
    // picometre inside the range so that rounding cannot put it past the end.
    state: { telescope: 0.429999999999 },
    promises: [
      {
        name: "the drawn-out pull bar is at its pull height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "pull" },
          along: "y",
        },
        equals: 1,
        within: 1e-9,
      },
    ],
  },
  "household-suitcase-overloaded-faulty": {
    create: () =>
      AutoMovieArchetypeBag.create({
        location: {
          file: "src/executable/cases/householdCases.ts",
          line: 115,
          column: 7,
        },
        ...CONTAINER_INPUTS.bag.suitcase,
        model: "lufthansa",
        pull: "pull100",
        mass: 3,
        load: 29.1,
        grossLimit: AutoMovieArchetypeBag.GROSS_LIMITS.iataPiece,
      }),
    faults: "The packed bag stays within its gross limit.",
  },
  "household-tote-overloaded-faulty": {
    create: () =>
      AutoMovieArchetypeBag.create({
        location: {
          file: "src/executable/cases/householdCases.ts",
          line: 119,
          column: 7,
        },
        ...CONTAINER_INPUTS.bag.tote,
        mass: 0.4,
        load: 16.1,
        grossLimit: 16.4,
      }),
    faults: "The packed bag stays within its gross limit.",
  },
  "household-rucksack-heavy": {
    create: () =>
      AutoMovieArchetypeBag.create({
        location: {
          file: "src/executable/cases/householdCases.ts",
          line: 163,
          column: 7,
        },
        ...CONTAINER_INPUTS.bag.backpack,
        mass: 1.5,
        load: 20,
        handleLength: 0.1,
        handleClearance: 0.04,
      }),
    promises: [
      ON_FLOOR,
      {
        name: "the packed rucksack weighs itself and its load",
        read: { type: "mass" },
        equals: 21.5,
        within: 1e-9,
      },
      {
        name: "its loop is as long as the author gave",
        read: { type: "size", site: "grip", of: "length" },
        equals: { read: { type: "dimension", id: "handleLength" } },
      },
    ],
  },
  "household-ashtray": {
    create: () =>
      AutoMovieArchetypeAshtray.create(
        {
          location: {
            file: "src/executable/cases/householdCases.ts",
            line: 123,
            column: 7,
          },
          model: "harris",
        },
        2,
      ),
    promises: [
      ON_FLOOR,
      {
        name: "the ashtray spans its diameter across",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
      {
        name: "the ashtray stands its height tall",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the rim stands at the rim height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "edge" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the supported inside floor stands above the base and below the rim",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "inside" },
          along: "y",
        },
        least: 0.001,
        most: { read: { type: "dimension", id: "height" } },
      },
    ],
  },
  "household-candle": {
    create: () =>
      AutoMovieArchetypeCandle.create({
        location: {
          file: "src/executable/cases/householdCases.ts",
          line: 163,
          column: 7,
        },
        length: LIGHT_INPUTS.candle.length,
        diameter: LIGHT_INPUTS.candle.diameter,
        mass: LIGHT_INPUTS.candle.mass,
      }),
    promises: [
      ON_FLOOR,
      {
        name: "the default candle is 25.5 cm tall",
        read: { type: "extent", along: "y" },
        equals: 0.255,
        within: 1e-9,
      },
      {
        name: "the wick socket is at the top",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "light" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the grip is halfway up the taper",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" }, times: 0.5 },
        within: 1e-9,
      },
    ],
  },
  "household-book": {
    create: () => AutoMovieArchetypeBook.create({ location: { file: "src/executable/cases/householdCases.ts", line: 197, column: 19 },  ...STATIONERY_INPUTS.book }),
    promises: [
      ON_FLOOR,
      {
        name: "the closed specimen is 13.3 cm wide",
        read: { type: "extent", along: "x" },
        equals: 0.133,
        within: 1e-9,
      },
      {
        name: "it is 20.6 cm long",
        read: { type: "extent", along: "z" },
        equals: 0.206,
        within: 1e-9,
      },
      {
        name: "its two boards and leaf make 2.4 cm",
        read: { type: "extent", along: "y" },
        equals: 0.024,
        within: 1e-9,
      },
    ],
  },
  "household-hardcover-with-its-cover-open": {
    create: () => AutoMovieArchetypeBook.create({ location: { file: "src/executable/cases/householdCases.ts", line: 310, column: 19 }, width: 0.17, length: 0.24, thickness: 0.04, leaf: 0.00012, cover: 0.003, mass: 0.9 }),
    state: { cover: 180 },
    promises: [
      ON_FLOOR,
      {
        name: "the open cover lies beside the pages",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "width" }, times: 2 },
        within: 1e-9,
      },
      {
        name: "the pages lie as thick as the book less its front cover",
        read: { type: "extent", parts: ["backCover", "back", "leaf", "front"], along: "y" },
        equals: 0.037,
        within: 1e-9,
      },
    ],
  },
  "household-book-of-covers-alone-faulty": {
    create: () => AutoMovieArchetypeBook.create({ location: { file: "src/executable/cases/householdCases.ts", line: 330, column: 19 }, ...STATIONERY_INPUTS.book, cover: 0.013 }),
    faults: "Pages lie between the two covers.",
  },
  "household-book-overopened-faulty": {
    create: () => AutoMovieArchetypeBook.create({ location: { file: "src/executable/cases/householdCases.ts", line: 221, column: 19 },  ...STATIONERY_INPUTS.book }),
    state: { hinge: 181 },
    faults: "Coordinate outside travel on hinge",
  },
  "household-table-lamp": {
    create: () =>
      AutoMovieArchetypeStandingLamp.create({
        location: {
          file: "src/executable/cases/householdCases.ts",
          line: 225,
          column: 7,
        },
        ...LIGHT_INPUTS.tableLamp,
      }),
    promises: LAMP,
  },
  "household-floor-lamp": {
    create: () =>
      AutoMovieArchetypeStandingLamp.create({
        location: {
          file: "src/executable/cases/householdCases.ts",
          line: 229,
          column: 7,
        },
        ...LIGHT_INPUTS.floorLamp,
      }),
    promises: LAMP,
  },
};
