import { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { AutoMovieArchetypeInfant } from "../../models/props/equipment/AutoMovieArchetypeInfant";
import { AutoMovieArchetypePotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";
import { AutoMovieArchetypeForestAxe } from "../../models/props/tool/AutoMovieArchetypeForestAxe";
import { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeLongTool } from "../../models/props/tool/AutoMovieArchetypeLongTool";
import { AutoMovieArchetypeMop } from "../../models/props/tool/AutoMovieArchetypeMop";
import { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { AutoMovieArchetypeScrewdriver } from "../../models/props/tool/AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeShavingRazor } from "../../models/props/tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { AutoMovieArchetypeStageHammerProp } from "../../models/props/tool/AutoMovieArchetypeStageHammerProp";
import { AutoMovieArchetypeTool } from "../../models/props/tool/AutoMovieArchetypeTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the surface it stands on. */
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

/** Some parts span one of the model's dimensions along one axis. */
function spans(
  along: "x" | "y" | "z",
  dimension: string,
  parts?: readonly string[],
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along, ...(parts ? { parts } : {}) },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** A part's top is one of the model's dimensions above the floor. */
function tops(part: string, dimension: string): IArchetypePromise {
  return {
    name: `the ${part} reaches the ${dimension} above the floor`,
    read: {
      type: "distance",
      from: { at: {} },
      to: { parts: [part], align: { y: "max" } },
      along: "y",
    },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** The facts that make each tool, hat and carried infant right. */
export const workshopCases: Readonly<Record<string, IArchetypeCase>> = {
  "workshop-garden-rake": {
    create: () => AutoMovieArchetypeRake.create(),
    promises: [RESTING, spans("y", "length"), spans("x", "width", ["head"])],
  },
  "workshop-hoe": {
    create: () => AutoMovieArchetypeRake.create({ kind: "hoe" }),
    promises: [
      // The blade hangs below the head it rests on.
      tops("handle", "length"),
      spans("x", "width", ["tines"]),
    ],
  },
  "workshop-mop": {
    create: () => AutoMovieArchetypeMop.create(),
    promises: [
      RESTING,
      spans("y", "length"),
      {
        name: "the upper hand is above the lower",
        read: {
          type: "distance",
          from: { site: "lowerGrip" },
          to: { site: "upperGrip" },
          along: "y",
        },
        least: 0.1,
        within: 1e-9,
      },
    ],
  },
  "workshop-screwdriver": {
    create: () => AutoMovieArchetypeScrewdriver.create(),
    promises: [RESTING, spans("y", "length")],
  },
  "workshop-hand-saw": {
    create: () => AutoMovieArchetypeHandSaw.create(),
    promises: [tops("blade", "length"), spans("y", "blade", ["blade"])],
  },
  "workshop-hat": {
    create: () => AutoMovieArchetypeHat.create(),
    promises: [
      RESTING,
      spans("y", "height"),
      spans("x", "width", ["brim"]),
      spans("x", "depth", ["crown"]),
    ],
  },
  "workshop-pottery-wheel": {
    create: () => ({
      success: true,
      value: AutoMovieArchetypePotteryWheel.create(),
    }),
    promises: [RESTING, tops("head", "height")],
  },
  "workshop-folding-knife": {
    create: () => AutoMovieArchetypeFoldingKnife.create(),
    promises: [
      {
        name: "the blade hinge turns through its full 180 degrees",
        read: { type: "size", site: "blade", of: "travel" },
        equals: 180,
        within: 1e-9,
      },
      {
        name: "the power grip closes across the 22 mm handle",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: 0.022,
        within: 1e-9,
      },
    ],
  },
  "workshop-forest-axe": {
    create: () => AutoMovieArchetypeForestAxe.create({}, 2),
    promises: [
      RESTING,
      spans("y", "length"),
      {
        name: "the striking face looks out along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "workshop-long-tool-broom": {
    create: () => AutoMovieArchetypeLongTool.create({ kind: "broom" }, 1),
    promises: [RESTING, spans("y", "length")],
  },
  "workshop-shaving-razor": {
    create: () => AutoMovieArchetypeShavingRazor.create({ model: "edwinJagger" }),
    promises: [
      spans("z", "length"),
      {
        name: "the cartridge's working surface spans 40 mm",
        read: { type: "size", site: "face", of: "width" },
        equals: 0.04,
        within: 1e-9,
      },
      {
        name: "the cartridge's working surface spans 15 mm",
        read: { type: "size", site: "face", of: "depth" },
        equals: 0.015,
        within: 1e-9,
      },
      {
        name: "the cartridge's working surface points up",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "workshop-spinning-rod": {
    create: () => AutoMovieArchetypeSpinningRod.create({}, 2),
    promises: [
      RESTING,
      spans("y", "length"),
      {
        name: "the tip stands the rod's length above the butt",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "tip" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the rod grip closes round the 25 mm handle",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: 0.025,
        within: 1e-9,
      },
    ],
  },
  "workshop-stage-hammer-prop": {
    create: () => AutoMovieArchetypeStageHammerProp.create({ height: 1.2 }, 1),
    promises: [
      RESTING,
      spans("y", "height"),
      {
        name: "the padded block's face looks out along +X",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "workshop-tool-dispatch-hammer": {
    create: () => AutoMovieArchetypeTool.create({ kind: "hammer" }, 1),
    promises: [RESTING, spans("y", "length")],
  },
  "workshop-swaddled-infant": {
    create: () => AutoMovieArchetypeInfant.create(),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("x", "head", ["head"]),
    ],
  },
};
