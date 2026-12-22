import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { AutoMovieArchetypeBanknote } from "../../models/props/equipment/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeChessPiece } from "../../models/props/equipment/AutoMovieArchetypeChessPiece";
import { AutoMovieArchetypeGamingChip } from "../../models/props/equipment/AutoMovieArchetypeGamingChip";
import { AutoMovieArchetypePen } from "../../models/props/equipment/AutoMovieArchetypePen";
import { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";
import { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the surface it is placed on. */
const RESTING: IArchetypePromise = {
  name: "the model rests at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** The model spans one of its own dimensions along one axis. */
function measures(
  along: "x" | "y" | "z",
  dimension: string,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** Another piece or food rests on the top at the stated height. */
const TOP_AT_HEIGHT: IArchetypePromise = {
  name: "what is set on top rests at the piece's height",
  read: { type: "distance", from: { at: {} }, to: { site: "top" }, along: "y" },
  equals: { read: { type: "dimension", id: "height" } },
  within: 1e-9,
};

/** The facts that make each table object right. */
export const tabletopCases: Readonly<Record<string, IArchetypeCase>> = {
  "tabletop-plate": {
    create: () =>
      AutoMovieArchetypeTableware.create(
        {
          location: { file: "src/executable/cases/tabletopCases.ts", line: 51, column: 7 },
          kind: "plate",
          model: "sidePlate",
        },
      ),
    promises: [RESTING, TOP_AT_HEIGHT],
  },
  "tabletop-platter": {
    create: () =>
      AutoMovieArchetypeTableware.create(
        {
          location: { file: "src/executable/cases/tabletopCases.ts", line: 63, column: 7 },
          kind: "platter",
          model: "serving27",
        },
      ),
    promises: [
      RESTING,
      TOP_AT_HEIGHT,
      {
        name: "the default platter is 27 cm long, its long side along X",
        read: { type: "extent", along: "x" },
        equals: 0.27,
        within: 1e-9,
      },
    ],
  },
  "tabletop-saucer": {
    create: () =>
      AutoMovieArchetypeTableware.create({
        location: { file: "src/executable/cases/tabletopCases.ts", line: 84, column: 7 },
        kind: "saucer",
      }),
    promises: [RESTING, TOP_AT_HEIGHT],
  },
  "tabletop-bread": {
    create: () =>
      AutoMovieArchetypeFood.create({
        location: {
          file: "src/executable/cases/tabletopCases.ts",
          line: 92,
          column: 7,
        },
        ...ACCESSORY_INPUTS.food.bread,
      }),
    promises: [RESTING],
  },
  "tabletop-apple": {
    create: () =>
      AutoMovieArchetypeFood.create({
        location: {
          file: "src/executable/cases/tabletopCases.ts",
          line: 104,
          column: 7,
        },
        kind: "apple",
        model: "extraSmall",
      }),
    promises: [RESTING],
  },
  "tabletop-drumstick": {
    create: () =>
      AutoMovieArchetypeFood.create({
        location: {
          file: "src/executable/cases/tabletopCases.ts",
          line: 116,
          column: 7,
        },
        ...ACCESSORY_INPUTS.food.drumstick,
      }),
    promises: [RESTING],
  },
  "tabletop-pen": {
    create: () => AutoMovieArchetypePen.create({ location: { file: "src/executable/cases/tabletopCases.ts", line: 81, column: 19 },  ...STATIONERY_INPUTS.pen }),
    promises: [
      measures("z", "length"),
      {
        name: "the pen writes at its far end",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
    ],
  },
  "tabletop-gaming-chip": {
    create: () => AutoMovieArchetypeGamingChip.create({ location: { file: "src/executable/cases/tabletopCases.ts", line: 99, column: 19 }, ...TABLETOP_INPUTS.chip }),
    promises: [
      RESTING,
      measures("x", "diameter"),
      measures("y", "thickness"),
    ],
  },
  "tabletop-banknote": {
    create: () => AutoMovieArchetypeBanknote.create({ location: { file: "src/executable/cases/tabletopCases.ts", line: 107, column: 19 } }),
    promises: [
      RESTING,
      measures("x", "length"),
      measures("y", "thickness"),
      measures("z", "width"),
    ],
  },
  "tabletop-chess-king": {
    create: () => AutoMovieArchetypeChessPiece.create({ location: { file: "src/executable/cases/tabletopCases.ts", line: 116, column: 19 }, mass: TABLETOP_INPUTS.pieces.king, kind: "king", side: "white" }),
    promises: [RESTING, measures("y", "height")],
  },
  "tabletop-chess-pawn": {
    create: () => AutoMovieArchetypeChessPiece.create({ location: { file: "src/executable/cases/tabletopCases.ts", line: 120, column: 19 }, mass: TABLETOP_INPUTS.pieces.pawn, kind: "pawn", side: "white" }),
    promises: [RESTING, measures("y", "height")],
  },
};
