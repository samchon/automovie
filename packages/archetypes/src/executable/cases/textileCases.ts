import { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";
import { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";
import { AutoMovieArchetypeCloth } from "../../models/props/household/AutoMovieArchetypeCloth";
import { AutoMovieArchetypeTableKnife } from "../../models/props/tool/AutoMovieArchetypeTableKnife";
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

/** One contact sits at a share of a dimension from the origin. */
function at(
  site: string,
  along: "x" | "y" | "z",
  dimension: string,
  times: number,
): IArchetypePromise {
  return {
    name: `the ${site} contact sits at its share of the ${dimension}`,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    equals: { read: { type: "dimension", id: dimension }, times },
    within: 1e-9,
  };
}

/** A towel or sheet laid flat, pinched at its four corners. */
function flat(model: "towel" | "sheet"): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeCloth.create({ model }),
    promises: [
      RESTING,
      measures("x", "width"),
      measures("y", "thickness"),
      measures("z", "length"),
      at("frontLeftCorner", "x", "width", 0.5),
      at("frontLeftCorner", "z", "length", 0.5),
      at("backRightCorner", "x", "width", -0.5),
      at("backRightCorner", "z", "length", -0.5),
    ],
  };
}

/** A line laid straight along X with a hold at each end. */
function line(model: "rope" | "lace"): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeCord.create({ model }),
    promises: [
      RESTING,
      measures("x", "length"),
      at("firstEnd", "x", "length", 0.5),
      at("secondEnd", "x", "length", -0.5),
      at("firstEnd", "y", "diameter", 0.5),
    ],
  };
}

/** A carried standard: a staff from the ground with its head ahead of it. */
function standard(
  kind: AutoMovieArchetypeScenicStandard.Kind,
): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeScenicStandard.create({ kind }),
    promises: [
      RESTING,
      measures("y", "length"),
      {
        name: "the head faces forward of the staff's axis",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "z",
        },
        least: {
          read: { type: "dimension", id: "shaftDiameter" },
          times: 0.5,
        },
      },
    ],
  };
}

/** The facts of held cloths, lines, carried standards and a table knife. */
export const textileCases: Readonly<Record<string, IArchetypeCase>> = {
  "textile-towel": flat("towel"),
  "textile-sheet": flat("sheet"),
  "textile-flag": {
    create: () => AutoMovieArchetypeCloth.create({ model: "flag" }),
    promises: [RESTING, measures("y", "staffLength")],
  },
  "textile-rope": line("rope"),
  "textile-lace": line("lace"),
  "textile-standard-banner": standard("banner"),
  "textile-standard-roundel": standard("roundel"),
  "textile-table-knife": {
    create: () => AutoMovieArchetypeTableKnife.create(),
    promises: [RESTING, measures("y", "length")],
  },
};
