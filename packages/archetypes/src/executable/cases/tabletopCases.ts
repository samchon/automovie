import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { AutoMovieArchetypeBanknote } from "../../models/props/equipment/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeChessPiece } from "../../models/props/equipment/AutoMovieArchetypeChessPiece";
import { AutoMovieArchetypeGamingChip } from "../../models/props/equipment/AutoMovieArchetypeGamingChip";
import { AutoMovieArchetypePen } from "../../models/props/equipment/AutoMovieArchetypePen";
import { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";
import { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { refusalCases } from "./internal/refusalCases";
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

/** What crowns a piece rises one of its dimensions above its head. */
function above(part: string, dimension: string): IArchetypePromise {
  return {
    name: `the ${part} rises its ${dimension} above the head`,
    read: {
      type: "distance",
      from: { parts: ["head"], align: { y: "max" } },
      to: { parts: [part], align: { y: "max" } },
      along: "y",
    },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** The knight's head is a horse's: long along the board and thin across it. */
const HORSE_HEAD: readonly IArchetypePromise[] = [
  {
    name: "the horse's head is as long as stated along the board",
    read: { type: "extent", along: "z", parts: ["head"] },
    equals: { read: { type: "dimension", id: "head" } },
    within: 1e-9,
  },
  {
    name: "the horse's head is as thick as stated across it",
    read: { type: "extent", along: "x", parts: ["head"] },
    equals: { read: { type: "dimension", id: "headThickness" } },
    within: 1e-9,
  },
];

/** A white piece of the tournament set with an author's changes. */
function piece(
  kind: AutoMovieArchetypeChessPiece.Kind,
  fixed?: AutoMovieArchetypeChessPiece.IParams["fixed"],
) {
  return AutoMovieArchetypeChessPiece.create({
    location: { file: "src/executable/cases/tabletopCases.ts", line: 92, column: 10 },
    mass: TABLETOP_INPUTS.pieces[kind],
    kind,
    side: "white",
    fixed,
  });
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
  "tabletop-banknote-of-an-own-size": {
    create: () =>
      AutoMovieArchetypeBanknote.create({
        location: { file: "src/executable/cases/tabletopCases.ts", line: 230, column: 7 },
        fixed: { length: 0.133, width: 0.072, thickness: 0.0001, mass: 0.0009 },
      }),
    promises: [
      RESTING,
      measures("x", "length"),
      measures("y", "thickness"),
      measures("z", "width"),
      {
        name: "the author's note is 133 mm long",
        read: { type: "extent", along: "x" },
        equals: 0.133,
      },
    ],
  },
  "tabletop-banknote-without-width-refused": {
    create: () =>
      AutoMovieArchetypeBanknote.create({
        location: { file: "src/executable/cases/tabletopCases.ts", line: 248, column: 7 },
        fixed: { width: 0 },
      }),
    refused: "Value outside The object has a width.",
  },
  "tabletop-chess-king": {
    create: () => AutoMovieArchetypeChessPiece.create({ location: { file: "src/executable/cases/tabletopCases.ts", line: 116, column: 19 }, mass: TABLETOP_INPUTS.pieces.king, kind: "king", side: "white" }),
    promises: [
      RESTING,
      measures("y", "height"),
      above("cross", "finial"),
      {
        name: "the king's cross spreads across the board, not along it",
        read: { type: "extent", along: "x", parts: ["cross"] },
        least: { read: { type: "extent", along: "z", parts: ["cross"] }, times: 2 },
      },
    ],
  },
  "tabletop-chess-queen": {
    create: () => piece("queen"),
    promises: [
      RESTING,
      measures("y", "height"),
      above("ball", "finial"),
      {
        name: "a point stands on the coronet's rim",
        each: "point-",
        read: {
          type: "distance",
          from: { parts: ["head"], align: { y: "max" } },
          to: { parts: ["$"] },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "tabletop-chess-bishop": {
    create: () => piece("bishop"),
    promises: [RESTING, measures("y", "height"), above("ball", "finial")],
  },
  "tabletop-chess-knight": {
    create: () => piece("knight"),
    promises: [RESTING, measures("y", "height"), ...HORSE_HEAD],
  },
  "tabletop-chess-knight-of-an-own-size": {
    create: () =>
      piece("knight", {
        height: 0.055,
        base: 0.026,
        head: 0.025,
        headThickness: 0.009,
        headHeight: 0.03,
      }),
    promises: [
      RESTING,
      measures("y", "height"),
      {
        name: "the base is as wide as stated",
        read: { type: "extent", along: "x", parts: ["base"] },
        equals: 0.026,
        within: 1e-9,
      },
      ...HORSE_HEAD,
    ],
  },
  "tabletop-chess-rook": {
    create: () => piece("rook"),
    promises: [
      RESTING,
      measures("y", "height"),
      above("merlon-0", "merlon"),
      above("merlon-5", "merlon"),
    ],
  },
  ...refusalCases(
    (fixed: AutoMovieArchetypeChessPiece.IParams["fixed"]) => piece("king", fixed),
    {
      "tabletop-chess-king-without-a-stem-refused": [
        { headHeight: 0.06, finial: 0.03 },
        "The stem rises between the foot and the head.",
      ],
      "tabletop-chess-king-with-a-wide-collar-refused": [
        { collar: 0.05 },
        "The collar stays within the base.",
      ],
      "tabletop-chess-king-with-a-wide-head-refused": [
        { head: 0.05 },
        "The head stays within the base.",
      ],
      "tabletop-chess-king-with-a-sunk-collar-refused": [
        { collar: 0.01 },
        "The collar stands out from the stem.",
      ],
      "tabletop-chess-king-with-merlons-refused": [
        { merlon: 0.005 },
        OTHER_KIND_REASON,
      ],
    },
  ),
  "tabletop-chess-pawn": {
    create: () => AutoMovieArchetypeChessPiece.create({ location: { file: "src/executable/cases/tabletopCases.ts", line: 120, column: 19 }, mass: TABLETOP_INPUTS.pieces.pawn, kind: "pawn", side: "white" }),
    promises: [RESTING, measures("y", "height")],
  },
};
