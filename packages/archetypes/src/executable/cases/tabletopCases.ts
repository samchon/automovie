import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { AutoMovieArchetypeBanknote } from "../../models/props/equipment/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeChessPiece } from "../../models/props/equipment/AutoMovieArchetypeChessPiece";
import { AutoMovieArchetypeGamingChip } from "../../models/props/equipment/AutoMovieArchetypeGamingChip";
import { AutoMovieArchetypePen } from "../../models/props/equipment/AutoMovieArchetypePen";
import { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";
import { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** A broad and thick chip of an author's own sizes. */
function gamingChip(change: Partial<AutoMovieArchetypeGamingChip.IChip>) {
  return AutoMovieArchetypeGamingChip.create({
    location: { file: "src/executable/cases/tabletopCases.ts", line: 19, column: 10 },
    diameter: 0.055,
    thickness: 0.0048,
    mass: 0.021,
    ...change,
  });
}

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

/** What a plate, a platter and a saucer keep whatever their sizes. */
const DISH: readonly IArchetypePromise[] = [
  RESTING,
  measures("y", "height"),
  {
    name: "food or another piece lies on the floor inside",
    read: { type: "distance", from: { at: {} }, to: { site: "top" }, along: "y" },
    equals: { read: { type: "dimension", id: "thickness" } },
    within: 1e-9,
  },
  {
    name: "the fingers pinch the rim across its thickness",
    read: { type: "size", site: "leftRim", of: "aperture" },
    equals: { read: { type: "dimension", id: "thickness" } },
    within: 1e-9,
  },
  {
    name: "the piece is hollow down to its floor",
    read: {
      type: "crossings",
      from: { at: { x: 0, y: 0.1, z: 0 } },
      to: { at: { x: 0, y: 0.007, z: 0 } },
    },
    equals: 0,
  },
];

type DishSizes = Partial<
  Record<AutoMovieArchetypeTableware.Dimension, number>
>;

/** A deep plate of an author's own sizes. */
const ownPlate = (change: DishSizes = {}) =>
  AutoMovieArchetypeTableware.create({
    location: { file: "src/executable/cases/tabletopCases.ts", line: 120, column: 3 },
    kind: "plate",
    model: "specimen",
    diameter: 0.24,
    height: 0.032,
    foot: 0.13,
    thickness: 0.005,
    mass: 0.5,
    ...change,
  });

/** A long platter of an author's own sizes. */
const ownPlatter = (change: DishSizes = {}) =>
  AutoMovieArchetypeTableware.create({
    location: { file: "src/executable/cases/tabletopCases.ts", line: 134, column: 3 },
    kind: "platter",
    model: "specimen",
    length: 0.4,
    width: 0.2,
    height: 0.04,
    footLength: 0.3,
    footWidth: 0.12,
    corner: 0.03,
    thickness: 0.006,
    mass: 1.1,
    ...change,
  });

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
    promises: DISH,
  },
  "tabletop-plate-of-an-own-size": {
    create: () => ownPlate(),
    promises: [
      ...DISH,
      MASS_PROMISE,
      measures("x", "diameter"),
      measures("z", "diameter"),
      ...placedAt("leftRim", { x: 0.12, y: 0.032 - 0.0025, z: 0 }),
      ...placedAt("rightRim", { x: -0.12, y: 0.032 - 0.0025, z: 0 }),
      // Half way up, the wall stands half way from the foot to the rim.
      {
        name: "nothing stands under the flaring rim",
        read: {
          type: "crossings",
          from: { at: { x: 0.12, y: 0.016, z: 0 } },
          to: { at: { x: 0.095, y: 0.016, z: 0 } },
        },
        equals: 0,
      },
    ],
  },
  "tabletop-platter-of-an-own-size": {
    create: () => ownPlatter(),
    promises: [
      ...DISH,
      MASS_PROMISE,
      measures("x", "length"),
      measures("z", "width"),
      ...placedAt("leftRim", { x: 0.2, y: 0.037, z: 0 }),
      {
        name: "the well is open from wall to wall",
        read: {
          type: "crossings",
          from: { at: { x: -0.16, y: 0.02, z: 0 } },
          to: { at: { x: 0.16, y: 0.02, z: 0 } },
        },
        equals: 0,
      },
    ],
  },
  "tabletop-slate-board-of-its-own-form": {
    // No kind names it: a flat stone board with a low lip.
    create: () =>
      AutoMovieArchetypeTableware.create({
        location: { file: "src/executable/cases/tabletopCases.ts", line: 212, column: 7 },
        form: {
          name: "slate board",
          outline: "rectangular",
          material: "stone",
          acoustic: "stone",
          color: "#3f4347",
        },
        length: 0.3,
        width: 0.2,
        height: 0.016,
        thickness: 0.006,
        corner: 0.01,
        mass: 0.9,
      }),
    promises: [
      ...DISH,
      MASS_PROMISE,
      measures("x", "length"),
      measures("z", "width"),
    ],
  },
  "tabletop-saucer-of-an-own-size": {
    create: () =>
      AutoMovieArchetypeTableware.create({
        location: { file: "src/executable/cases/tabletopCases.ts", line: 195, column: 7 },
        kind: "saucer",
        diameter: 0.155,
        height: 0.02,
        mass: 0.19,
      }),
    promises: [...DISH, MASS_PROMISE, measures("x", "diameter")],
  },
  ...faultyCases(ownPlate, {
    "tabletop-plate-foot-past-rim-faulty": [
      { foot: 0.3 },
      "The wall flares out from the foot.",
    ],
    "tabletop-plate-all-floor-faulty": [
      { thickness: 0.02 },
      "The wall rises above the floor.",
    ],
    "tabletop-plate-with-a-length-faulty": [{ length: 0.3 }, OTHER_KIND_REASON],
  }),
  ...faultyCases(ownPlatter, {
    "tabletop-platter-all-corner-faulty": [
      { corner: 0.07 },
      "The cut corners leave a side between them.",
    ],
    "tabletop-platter-foot-past-rim-faulty": [
      { footWidth: 0.21 },
      "The wall flares out from the foot across the width.",
    ],
    "tabletop-platter-with-a-diameter-faulty": [
      { diameter: 0.3 },
      OTHER_KIND_REASON,
    ],
  }),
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
      ...DISH,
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
    promises: DISH,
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
  "tabletop-gaming-chip-of-an-own-size": {
    create: () => gamingChip({}),
    promises: [
      RESTING,
      MASS_PROMISE,
      measures("x", "diameter"),
      measures("z", "diameter"),
      measures("y", "thickness"),
      ...placedAt("top", { x: 0, y: 0.0048, z: 0 }),
      {
        name: "the fingertips span the whole disc",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(gamingChip, {
    "tabletop-gaming-chip-without-a-diameter-faulty": [
      { diameter: 0 },
      "Value outside Measured diameter of this specimen.",
    ],
    "tabletop-gaming-chip-without-a-thickness-faulty": [
      { thickness: 0 },
      "Value outside Measured thickness of this specimen.",
    ],
  }),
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
  "tabletop-banknote-without-width-faulty": {
    create: () =>
      AutoMovieArchetypeBanknote.create({
        location: { file: "src/executable/cases/tabletopCases.ts", line: 248, column: 7 },
        fixed: { width: 0 },
      }),
    faults: "Value outside The object has a width.",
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
  ...faultyCases(
    (fixed: AutoMovieArchetypeChessPiece.IParams["fixed"]) => piece("king", fixed),
    {
      "tabletop-chess-king-without-a-stem-faulty": [
        { headHeight: 0.06, finial: 0.03 },
        "The stem rises between the foot and the head.",
      ],
      "tabletop-chess-king-with-a-wide-collar-faulty": [
        { collar: 0.05 },
        "The collar stays within the base.",
      ],
      "tabletop-chess-king-with-a-wide-head-faulty": [
        { head: 0.05 },
        "The head stays within the base.",
      ],
      "tabletop-chess-king-with-a-sunk-collar-faulty": [
        { collar: 0.01 },
        "The collar stands out from the stem.",
      ],
      "tabletop-chess-king-with-merlons-faulty": [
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
