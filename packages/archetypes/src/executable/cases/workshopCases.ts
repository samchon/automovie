import { WEARABLE_INPUTS } from "./internal/WEARABLE_INPUTS";
import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { FISHING_INPUTS } from "./internal/FISHING_INPUTS";
import { LONG_TOOL_INPUTS } from "./internal/LONG_TOOL_INPUTS";
import { OWN_CRAFT_TOOL_INPUTS } from "./internal/OWN_CRAFT_TOOL_INPUTS";
import { OWN_LONG_TOOL_INPUTS } from "./internal/OWN_LONG_TOOL_INPUTS";
import { TOOL_INPUTS } from "./internal/TOOL_INPUTS";
import { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { AutoMovieArchetypeInfant } from "../../models/props/equipment/AutoMovieArchetypeInfant";
import { AutoMovieArchetypePotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";
import { AutoMovieArchetypeForestAxe } from "../../models/props/tool/AutoMovieArchetypeForestAxe";
import { AutoMovieArchetypeHammer } from "../../models/props/tool/AutoMovieArchetypeHammer";
import { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeLongTool } from "../../models/props/tool/AutoMovieArchetypeLongTool";
import { AutoMovieArchetypeMop } from "../../models/props/tool/AutoMovieArchetypeMop";
import { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { AutoMovieArchetypeScrewdriver } from "../../models/props/tool/AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeShavingRazor } from "../../models/props/tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { AutoMovieArchetypeStageHammerProp } from "../../models/props/tool/AutoMovieArchetypeStageHammerProp";
import { AutoMovieArchetypeTableKnife } from "../../models/props/tool/AutoMovieArchetypeTableKnife";
import { AutoMovieArchetypeTool } from "../../models/props/tool/AutoMovieArchetypeTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

/** A five-bladed razor no maker's record lists. */
function ownRazor(change: Partial<AutoMovieArchetypeShavingRazor.IParams>) {
  return AutoMovieArchetypeShavingRazor.create({
    location: { file: "src/executable/cases/workshopCases.ts", line: 26, column: 10 },
    ...CARE_INPUTS.razor,
    model: "specimen",
    length: 0.145,
    mass: 0.05,
    headWidth: 0.046,
    pivot: 30,
    blades: 5,
    ...change,
  });
}

/** A long surf rod of an author's own build, with no bound on its length. */
function ownRod(change: Partial<AutoMovieArchetypeSpinningRod.IParams>) {
  return AutoMovieArchetypeSpinningRod.create({
    location: { file: "src/executable/cases/workshopCases.ts", line: 39, column: 10 },
    length: 3.6,
    mass: 0.62,
    gripDiameter: 0.03,
    retrieve: 0.95,
    crank: 0.075,
    gripLength: 0.45,
    blankDiameter: 0.018,
    tipDiameter: 0.003,
    reelDrop: 0.09,
    spool: 0.06,
    spoolLength: 0.03,
    handleReach: 0.08,
    knobDiameter: 0.024,
    knobLength: 0.035,
    guide: 0.016,
    line: 0.0004,
    reelHeight: 0.07,
    reelRise: 0.06,
    guides: 8,
    ...change,
  });
}

/** An engineer's hammer with a ball peen, of an author's sizes. */
function ownHammer(change: Partial<AutoMovieArchetypeHammer.IParams>) {
  return AutoMovieArchetypeHammer.create({
    location: { file: "src/executable/cases/workshopCases.ts", line: 68, column: 10 },
    length: 0.36,
    gripDiameter: 0.032,
    mass: 0.95,
    headMass: 0.68,
    headHeight: 0.036,
    headWidth: 0.034,
    headSpan: 0.125,
    peen: "ball",
    peenLength: 0.055,
    gripLength: 0.14,
    ...change,
  });
}

/** A mop, a rake, a hoe and an axe of an author's own sizes throughout. */
function ownMop(change: Partial<AutoMovieArchetypeMop.IParams>) {
  return AutoMovieArchetypeMop.create({ ...OWN_LONG_TOOL_INPUTS.mop, ...change });
}
function ownRake(change: Partial<AutoMovieArchetypeRake.INamedParams>) {
  return AutoMovieArchetypeRake.create({ ...OWN_LONG_TOOL_INPUTS.rake, ...change });
}
function ownHoe(change: Partial<AutoMovieArchetypeRake.INamedParams>) {
  return AutoMovieArchetypeRake.create({ ...OWN_LONG_TOOL_INPUTS.hoe, ...change });
}
function ownAxe(change: Partial<AutoMovieArchetypeForestAxe.IParams>) {
  return AutoMovieArchetypeForestAxe.create({ ...OWN_LONG_TOOL_INPUTS.forestAxe, ...change });
}

/** A craft tool of an author's own sizes throughout. */
function ownCraftTool(
  change: Pick<AutoMovieArchetypeCraftTool.INamedParams, "kind"> & AutoMovieArchetypeCraftTool.ISize,
) {
  return AutoMovieArchetypeCraftTool.create({
    location: { file: "src/executable/cases/workshopCases.ts", line: 105, column: 10 },
    ...OWN_CRAFT_TOOL_INPUTS[change.kind],
    ...change,
  });
}

/** Such a tool reaches its length, and what makes its kind stands at its place. */
function craftTool(
  kind: AutoMovieArchetypeCraftTool.Kind,
  own: IArchetypePromise,
): IArchetypeCase {
  return {
    create: () => ownCraftTool({ kind }),
    promises: [
      spans("z", "length"),
      {
        name: "the hand closes round the held run's middle",
        read: { type: "distance", from: { at: {} }, to: { site: "grip" }, along: "z" },
        equals: { read: { type: "size", site: "grip", of: "length" }, times: 0.5 },
        within: 1e-9,
      },
      own,
    ],
  };
}

/** A long narrow folding knife of an author's own sizes throughout. */
function ownKnife(change: Partial<AutoMovieArchetypeFoldingKnife.IParams>) {
  return AutoMovieArchetypeFoldingKnife.create({
    location: { file: "src/executable/cases/workshopCases.ts", line: 106, column: 10 },
    blade: 0.095,
    handle: 0.12,
    width: 0.026,
    thickness: 0.014,
    bladeThickness: 0.003,
    setback: 0.01,
    stud: 0.016,
    studRadius: 0.0025,
    mass: 0.13,
    ...change,
  });
}

/** The blade and its stud meet no part of the handle at one angle. */
function clearBlade(degrees: number): IArchetypeCase {
  return {
    create: () => ownKnife({}),
    state: { blade: degrees },
    promises: [
      {
        name: "the blade clears the scales and the spacer",
        read: { type: "gap", from: ["blade"], to: ["scaleLeft", "scaleRight", "spacer"] },
        least: 0.0002,
      },
      {
        name: "the stud clears the scales",
        read: { type: "gap", from: ["stud"], to: ["scaleLeft", "scaleRight"] },
        least: 0.0002,
      },
    ],
  };
}

/** A larger infant whose head falls back past its nape. */
function ownInfant(change: Partial<AutoMovieArchetypeInfant.IParams>) {
  return AutoMovieArchetypeInfant.create({
    location: { file: "src/executable/cases/workshopCases.ts", line: 40, column: 10 },
    length: 0.55,
    head: 0.14,
    width: 0.17,
    depth: 0.12,
    mass: 5.5,
    headMass: 1.3,
    back: 0.7,
    neck: 60,
    ...change,
  });
}

/** The potter's wheel with some sizes of its author's. */
function potteryWheel(fixed: Partial<AutoMovieArchetypePotteryWheel.ISize>) {
  return AutoMovieArchetypePotteryWheel.create({
    location: {
      file: "src/executable/cases/workshopCases.ts",
      line: 26,
      column: 10,
    },
    fixed,
  });
}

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
    create: () =>
      AutoMovieArchetypeRake.create({
        location: {
          file: "src/executable/cases/workshopCases.ts",
          line: 69,
          column: 7,
        },
        kind: "rake",
        length: 1.52,
        width: 0.36,
        mass: 1.25,
      }),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("x", "width", ["head"]),
      {
        name: "the tines work the ground with their face along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the working face spans the head's width",
        read: { type: "size", site: "face", of: "width" },
        equals: { read: { type: "extent", along: "x", parts: ["head"] } },
        within: 1e-9,
      },
    ],
  },
  "workshop-hoe": {
    create: () =>
      AutoMovieArchetypeRake.create({
        location: {
          file: "src/executable/cases/workshopCases.ts",
          line: 100,
          column: 7,
        },
        kind: "hoe",
        length: 1.52,
        width: 0.36,
        mass: 1.25,
      }),
    promises: [
      // The blade hangs below the head it rests on.
      tops("handle", "length"),
      spans("x", "width", ["tines"]),
    ],
  },
  "workshop-mop": {
    create: () => AutoMovieArchetypeMop.create(LONG_TOOL_INPUTS.mop, 1),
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
  "workshop-garden-rake-of-its-author": {
    create: () => ownRake({}),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("x", "width", ["head"]),
      spans("y", "thickness", ["tines"]),
      spans("x", "handleDiameter", ["handle"]),
    ],
  },
  "workshop-hoe-of-its-author": {
    create: () => ownHoe({}),
    promises: [
      RESTING,
      tops("handle", "length"),
      tops("head", "bladeHeight"),
      spans("z", "reach", ["tines"]),
      spans("x", "handleDiameter", ["handle"]),
    ],
  },
  "workshop-mop-of-its-author-turned-to-its-ends": {
    create: () => ownMop({}),
    state: travelEndState({ tilt: "travel", roll: "reverse" }),
    promises: [
      travelPromise("tilt"),
      travelPromise("roll", "reverse"),
      {
        name: "the shaft clears the pad",
        read: { type: "gap", from: ["shaft"], to: ["head", "foot"] },
        least: 0.001,
      },
      tops("shaft", "length"),
    ],
  },
  "workshop-forest-axe-of-its-author": {
    create: () => ownAxe({}),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("x", "headThickness", ["head"]),
      spans("y", "edge", ["head"]),
      spans("z", "headLength", ["head"]),
    ],
  },
  ...faultyCases(ownRake, {
    "workshop-garden-rake-of-tines-thicker-than-its-bar-faulty": [
      { thickness: 0.04 },
      "The tines are set in the head bar.",
    ],
  }),
  ...faultyCases(ownHoe, {
    "workshop-hoe-with-its-blade-above-its-head-faulty": [
      { bladeHeight: 0.015 },
      "The blade reaches below its head.",
    ],
  }),
  ...faultyCases(ownMop, {
    "workshop-mop-held-by-its-joint-faulty": [
      { lowerGripHeight: 0.07 },
      "The lower hand holds the shaft above the pad's joint.",
    ],
  }),
  ...faultyCases(ownAxe, {
    "workshop-forest-axe-with-a-blunt-bit-faulty": [
      { bitThickness: 0.04 },
      "The bit is ground thinner than the poll.",
    ],
  }),
  "workshop-screwdriver": {
    create: () => AutoMovieArchetypeScrewdriver.create({ location: { file: "src/executable/cases/workshopCases.ts", line: 110, column: 19 },  ...TOOL_INPUTS.screwdriver }, 1),
    promises: [
      RESTING,
      spans("y", "length"),
      {
        name: "the shank rises from the handle's top",
        read: {
          type: "distance",
          from: { parts: ["handle"], align: { y: "max" } },
          to: { parts: ["shank"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the working face sits at the tip, the length up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the working face points out of the tip along +Y",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "workshop-slotted-screwdriver": {
    // A long driver with a flat point, of an author's sizes.
    create: () =>
      AutoMovieArchetypeScrewdriver.create({
        location: { file: "src/executable/cases/workshopCases.ts", line: 262, column: 7 },
        gripDiameter: 0.035,
        tip: "slot",
        length: 0.3,
        blade: 0.2,
        mass: 0.18,
        shankDiameter: 0.008,
        tipLength: 0.01,
        tipThickness: 0.0016,
      }),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("y", "tipLength", ["tip"]),
      spans("z", "tipThickness", ["tip"]),
    ],
  },
  "workshop-screwdriver-all-shank-faulty": {
    create: () =>
      AutoMovieArchetypeScrewdriver.create({
        location: { file: "src/executable/cases/workshopCases.ts", line: 282, column: 7 },
        gripDiameter: 0.035,
        blade: 0.3,
      }),
    faults: "leaves a handle",
  },
  "workshop-ball-peen-hammer": {
    create: () => ownHammer({}),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("z", "headSpan", ["head", "neck", "ball"]),
      {
        name: "block, neck and ball share the head's mass",
        read: { type: "mass", parts: ["head", "neck", "ball"] },
        equals: { read: { type: "dimension", id: "headMass" } },
        within: 1e-9,
      },
    ],
  },
  "workshop-hammer-all-claw-faulty": {
    create: () => ownHammer({ peen: "claw", peenLength: 0.125 }),
    faults: "striking block is a part",
  },
  "workshop-dinner-knife-of-its-author": {
    create: () =>
      AutoMovieArchetypeTableKnife.create({
        location: { file: "src/executable/cases/workshopCases.ts", line: 312, column: 7 },
        gripDiameter: 0.0095,
        length: 0.21,
        blade: 0.11,
        bladeWidth: 0.02,
        bladeThickness: 0.0015,
        mass: 0.07,
      }),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("y", "blade", ["blade"]),
      spans("z", "bladeWidth", ["blade"]),
      spans("x", "bladeThickness", ["blade"]),
    ],
  },
  "workshop-table-knife-all-tip-faulty": {
    create: () =>
      AutoMovieArchetypeTableKnife.create({
        location: { file: "src/executable/cases/workshopCases.ts", line: 332, column: 7 },
        gripDiameter: 0.0095,
        model: "eichenlaub",
        blade: 0.015,
      }),
    faults: "straight edge",
  },
  "workshop-rip-saw-of-its-author": {
    // A short saw with 40 coarse teeth.
    create: () =>
      AutoMovieArchetypeHandSaw.create({
        location: { file: "src/executable/cases/workshopCases.ts", line: 343, column: 7 },
        ...TOOL_INPUTS.saw,
        teeth: 40,
        toothDepth: 0.006,
        sheet: 0.0015,
        gripLength: 0.1,
        length: 0.5,
        blade: 0.4,
      }),
    promises: [
      tops("blade", "length"),
      spans("y", "blade", ["blade"]),
      spans("x", "sheet", ["blade"]),
      spans("z", "bladeWidth", ["teeth"]),
    ],
  },
  "workshop-saw-teeth-as-deep-as-its-blade-faulty": {
    create: () =>
      AutoMovieArchetypeHandSaw.create({
        location: { file: "src/executable/cases/workshopCases.ts", line: 363, column: 7 },
        ...TOOL_INPUTS.saw,
        toothDepth: TOOL_INPUTS.saw.bladeWidth,
      }),
    faults: "cut into the blade",
  },
  "workshop-hand-saw": {
    create: () => AutoMovieArchetypeHandSaw.create({ location: { file: "src/executable/cases/workshopCases.ts", line: 145, column: 19 },  ...TOOL_INPUTS.saw }, 1),
    promises: [
      tops("blade", "length"),
      spans("y", "blade", ["blade"]),
      {
        name: "the grip sits at the middle of the heel below the blade",
        read: { type: "distance", from: { at: {} }, to: { site: "grip" }, along: "y" },
        equals: {
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: ["blade"], align: { y: "min" } },
            along: "y",
          },
          times: 0.5,
        },
        within: 1e-9,
      },
      {
        name: "the grip closes round the drawn grip diameter",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "dimension", id: "gripDiameter" } },
        within: 1e-9,
      },
      ...(["heelFront", "heelBack"] as const).map(
        (heel): IArchetypePromise => ({
          name: `the ${heel} cheek reaches the blade's root`,
          read: {
            type: "distance",
            from: { parts: ["blade"], align: { y: "min" } },
            to: { parts: [heel], align: { y: "max" } },
            along: "y",
          },
          least: -1e-9,
        }),
      ),
      {
        name: "the tooth line looks out along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the tooth line lies on the blade's +Z edge",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "z" },
        equals: {
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: ["blade"], align: { z: "max" } },
            along: "z",
          },
        },
        within: 1e-9,
      },
      {
        name: "the tooth line runs the blade's length",
        read: { type: "size", site: "face", of: "length" },
        equals: { read: { type: "dimension", id: "blade" } },
        within: 1e-9,
      },
    ],
  },
  "workshop-hat": {
    create: () => AutoMovieArchetypeHat.create({ location: { file: "src/executable/cases/workshopCases.ts", line: 213, column: 19 },  ...WEARABLE_INPUTS.hat }, 1),
    promises: [
      RESTING,
      spans("y", "height"),
      spans("x", "width", ["brim"]),
      spans("x", "depth", ["crown"]),
    ],
  },
  "workshop-pottery-wheel": {
    create: () =>
      AutoMovieArchetypePotteryWheel.create({
        location: {
          file: "src/executable/cases/workshopCases.ts",
          line: 239,
          column: 7,
        },
      }),
    promises: [
      RESTING,
      tops("head", "height"),
      spans("x", "head", ["head"]),
      {
        name: "the clay is open down to its floor",
        read: {
          type: "crossings",
          from: { at: { y: 0.52 } },
          to: { at: { y: 0.6 } },
        },
        equals: 0,
      },
    ],
  },
  "workshop-pottery-wheel-turned": {
    create: () => potteryWheel({}),
    state: { head: 90 },
    promises: [
      {
        name: "a quarter turn brings the mark from +Z to +X",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "mark" },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "mark" } },
        within: 1e-9,
      },
      {
        name: "the mark's outward direction turns with it",
        read: { type: "angle", from: { site: "mark", axis: "x" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "workshop-pottery-wheel-raised": {
    create: () => potteryWheel({}),
    state: { raise: 0.1 },
    promises: [
      {
        name: "the wall's top is drawn up by the whole rise",
        read: {
          type: "distance",
          from: { parts: ["head"], align: { y: "max" } },
          to: { site: "outside" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "start" },
          plus: { read: { type: "dimension", id: "rise" } },
        },
      },
    ],
  },
  "workshop-pottery-wheel-by-its-author": {
    create: () =>
      potteryWheel({
        height: 0.52,
        head: 0.36,
        headThickness: 0.02,
        column: 0.2,
        clay: 0.1,
        floor: 0.012,
        wall: 0.01,
        start: 0.05,
        rise: 0.15,
        mark: 0.16,
        mass: 55,
      }),
    promises: [
      RESTING,
      tops("head", "height"),
      spans("x", "head", ["head"]),
      spans("y", "headThickness", ["head"]),
      spans("x", "column", ["stand"]),
      spans("y", "floor", ["lump"]),
      {
        name: "the fingers meet through the wall's thickness",
        read: {
          type: "distance",
          from: { site: "inside" },
          to: { site: "outside" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "wall" } },
      },
      {
        name: "the wall rises by the author's rise",
        read: { type: "size", site: "raise", of: "travel" },
        equals: { read: { type: "dimension", id: "rise" } },
      },
      {
        name: "the mark lies the author's distance from the axis",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "mark" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "mark" } },
      },
      {
        name: "the model weighs what its author states",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(potteryWheel, {
    "workshop-pottery-wheel-mark-off-the-head": [
      { mark: 0.16 },
      // A mark is a point, which leaves the head whole and stands beside its rim.
      "over the edge of a face of head at rest",
    ],
    "workshop-pottery-wheel-clay-off-the-head": [
      { clay: 0.16 },
      "lump reaches",
    ],
    "workshop-pottery-wheel-solid-clay": [
      { wall: 0.061 },
      "The clay is open inside its wall.",
    ],
    "workshop-pottery-wheel-without-a-wall": [
      { start: 0.029 },
      "The wall stands up from the clay's floor.",
    ],
    "workshop-pottery-wheel-head-on-the-floor": [
      { height: 0.029 },
      "The column carries the head above the floor.",
    ],
    "workshop-pottery-wheel-column-beyond-the-head": [
      { column: 0.31 },
      "stand reaches",
    ],
  }),
  "workshop-folding-knife": {
    create: () =>
      AutoMovieArchetypeFoldingKnife.create({
        location: {
          file: "src/executable/cases/workshopCases.ts",
          line: 253,
          column: 7,
        },
      }),
    promises: [
      {
        name: "the blade hinge turns through its full 180 degrees",
        read: { type: "size", site: "blade", of: "travel" },
        equals: 180,
        within: 1e-9,
      },
      {
        name: "the power grip closes across the handle from below",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "extent", parts: ["scaleLeft"], along: "y" } },
        within: 1e-9,
      },
    ],
  },
  "workshop-craft-paintbrush-of-its-author": craftTool("paintbrush", spans("z", "tipLength", ["hairs"])),
  "workshop-craft-baton-of-its-author": craftTool("baton", {
    name: "the hand closes round the bulb",
    read: { type: "size", site: "grip", of: "aperture" },
    equals: { read: { type: "extent", along: "x", parts: ["knob"] } },
    within: 1e-9,
  }),
  "workshop-craft-needle-of-its-author": craftTool("needle", {
    name: "the eye is behind the butt's web",
    read: { type: "distance", from: { at: {} }, to: { site: "eye" }, along: "z" },
    equals: 0.0026,
    within: 1e-9,
  }),
  "workshop-craft-knitting-needle-of-its-author": craftTool("knittingNeedle", {
    name: "the stitch sits its place behind the tip",
    read: { type: "distance", from: { site: "stitch" }, to: { site: "tip" }, along: "z" },
    equals: { read: { type: "dimension", id: "stitch" } },
    within: 1e-9,
  }),
  "workshop-craft-loop-tool-of-its-author": craftTool("loopTool", {
    name: "the loop is as wide as stated",
    read: { type: "extent", along: "x", parts: ["loop"] },
    equals: 0.043,
    within: 1e-9,
  }),
  ...faultyCases(ownCraftTool, {
    "workshop-craft-paintbrush-without-a-shaft-to-hold-faulty": [
      { kind: "paintbrush", ferrule: 0.13 },
      "The hand holds the shaft behind its ferrule.",
    ],
    "workshop-craft-baton-thicker-at-its-tip-faulty": [
      { kind: "baton", tipRadius: 0.004 },
      "The tip is no thicker than its shaft.",
    ],
    "workshop-craft-needle-of-eye-alone-faulty": [
      { kind: "needle", eye: 0.05 },
      "The shaft runs between the eye and the working end.",
    ],
    "workshop-craft-knitting-needle-with-its-stitch-on-the-point-faulty": [
      { kind: "knittingNeedle", stitch: 0.01 },
      "A stitch sits behind the point.",
    ],
    "workshop-craft-loop-tool-with-a-closed-loop-faulty": [
      { kind: "loopTool", wire: 0.03 },
      "The wire stands round an open loop.",
    ],
  }),
  "workshop-craft-etching-needle-of-its-own-parts": {
    // A steel point in no kind: a wooden stop at the butt and no stitch.
    create: () =>
      AutoMovieArchetypeCraftTool.create({
        location: { file: "src/executable/cases/workshopCases.ts", line: 815, column: 7 },
        id: "etching needle",
        form: {
          name: "etching needle",
          material: "steel",
          end: "point",
          stitch: false,
          butt: { material: "wood", held: true },
          grip: "precision",
        },
        length: 0.15,
        radius: 0.0015,
        grip: 0.08,
        mass: 0.02,
        tipLength: 0.02,
        tipRadius: 0.0001,
        knob: 0.004,
        knobLength: 0.08,
      }),
    promises: [
      spans("z", "length"),
      spans("z", "tipLength", ["point"]),
      {
        name: "the hand closes round the wooden handle",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "extent", along: "x", parts: ["knob"] } },
        within: 1e-9,
      },
    ],
  },
  "workshop-folding-knife-of-its-author-folded": clearBlade(0),
  "workshop-folding-knife-of-its-author-half-open": clearBlade(90),
  "workshop-folding-knife-of-its-author-open": clearBlade(180),
  ...faultyCases(ownKnife, {
    "workshop-folding-knife-with-a-blade-past-its-butt-faulty": [
      { blade: 0.112 },
      "The folded blade lies within the handle.",
    ],
    "workshop-folding-knife-with-a-blade-as-thick-as-its-handle-faulty": [
      { bladeThickness: 0.012 },
      "Two scales close round the blade.",
    ],
    "workshop-folding-knife-with-its-stud-in-the-handle-faulty": [
      { stud: 0.011 },
      "The open blade's stud stands before the handle.",
    ],
  }),
  "workshop-forest-axe": {
    create: () => AutoMovieArchetypeForestAxe.create({ location: { file: "src/executable/cases/workshopCases.ts", line: 242, column: 19 },  pollInset: 0.02 }, 2),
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
    create: () => AutoMovieArchetypeLongTool.create(LONG_TOOL_INPUTS.broom, 1),
    promises: [RESTING, spans("y", "length")],
  },
  "workshop-shaving-razor-of-an-own-size-tilted": {
    create: () => ownRazor({}),
    state: travelEndState("pivot"),
    promises: [
      spans("x", "headWidth", ["head"]),
      travelPromise("pivot"),
      {
        name: "the blades tilt back by the stated angle",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "y" },
        equals: { read: { type: "dimension", id: "pivot" } },
        within: 1e-6,
      },
      {
        name: "five blades lie one behind the other",
        each: "blade-",
        read: { type: "gap", from: ["$"], to: ["$next"] },
        least: 0.0005,
      },
      {
        name: "the fifth blade is there",
        read: { type: "extent", along: "x", parts: ["blade-4"] },
        equals: { read: { type: "dimension", id: "headWidth" }, times: 0.92 },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownRazor, {
    "workshop-shaving-razor-turning-over-faulty": [
      { pivot: 120 },
      "Value outside The cartridge tilts back on the handle.",
    ],
    "workshop-shaving-razor-without-a-handle-faulty": [
      { headLength: 0.15 },
      "Value outside The head leaves a positive handle length.",
    ],
  }),
  "workshop-shaving-razor": {
    create: () => AutoMovieArchetypeShavingRazor.create({ location: { file: "src/executable/cases/workshopCases.ts", line: 262, column: 19 }, ...CARE_INPUTS.razor, model: "edwinJagger" }),
    promises: [
      spans("z", "length"),
      {
        name: "the cartridge's working surface spans the head across the handle",
        read: { type: "size", site: "face", of: "width" },
        equals: { read: { type: "extent", parts: ["head"], along: "x" } },
        within: 1e-9,
      },
      {
        name: "the cartridge's working surface spans the head along the handle",
        read: { type: "size", site: "face", of: "depth" },
        equals: { read: { type: "extent", parts: ["head"], along: "z" } },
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
    create: () => AutoMovieArchetypeSpinningRod.create(FISHING_INPUTS.rod, 2),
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
        name: "the rod grip closes round the butt grip it holds",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "extent", parts: ["butt-grip"], along: "x" } },
        within: 1e-9,
      },
      {
        name: "the butt grip runs the grip's length up from the butt",
        read: { type: "size", site: "grip", of: "length" },
        equals: { read: { type: "extent", parts: ["butt-grip"], along: "y" } },
        within: 1e-9,
      },
      {
        name: "the blank is as thick as stated where it leaves the grip",
        read: { type: "extent", parts: ["rod"], along: "x" },
        equals: { read: { type: "dimension", id: "blankDiameter" } },
        within: 1e-9,
      },
    ],
  },
  "workshop-surf-rod-reeling": {
    create: () => ownRod({}),
    state: { crank: 90 },
    promises: [
      RESTING,
      spans("y", "length"),
      spans("y", "gripLength", ["butt-grip"]),
      spans("y", "spoolLength", ["spool"]),
      spans("y", "reelHeight", ["reel"]),
      {
        name: "the knob has turned level with its hub",
        read: { type: "distance", from: { site: "crank" }, to: { site: "handle" }, along: "y" },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the knob stands the crank's radius ahead of its hub",
        read: { type: "distance", from: { site: "crank" }, to: { site: "handle" }, along: "z" },
        equals: { read: { type: "dimension", id: "crank" } },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownRod, {
    "workshop-rod-longer-than-its-place": [
      { maximumLength: 3 },
      "The rod must reach above the reel and fit the specified installation.",
    ],
    "workshop-rod-ending-below-its-reel": [
      { length: 0.5 },
      "The rod must reach above the reel and fit the specified installation.",
    ],
    "workshop-rod-thicker-at-its-tip": [
      { tipDiameter: 0.02 },
      "The blank narrows toward its tip.",
    ],
    "workshop-rod-with-a-grip-inside-its-blank": [
      { gripDiameter: 0.016 },
      "The grip surrounds the blank.",
    ],
    "workshop-rod-with-a-crank-below-the-butt": [
      { crank: 0.49 },
      "The knob must clear the butt plane.",
    ],
    "workshop-rod-with-its-knob-inside-the-reel": [
      { handleReach: 0.03 },
      "The arm stands beside the reel and the knob beyond it.",
    ],
    "workshop-rod-with-a-line-too-thick-for-its-guides": [
      { line: 0.02 },
      "The line runs through its guides.",
    ],
  }),
  "workshop-stage-hammer-prop": {
    create: () => AutoMovieArchetypeStageHammerProp.create({
      location: { file: "src/executable/cases/workshopCases.ts", line: 317, column: 19 },
      height: 1.2, mass: 0.2,
    }, 1),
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
    create: () => AutoMovieArchetypeTool.create({ location: { file: "src/executable/cases/workshopCases.ts", line: 326, column: 19 },  ...TOOL_INPUTS.hammer }, 1),
    promises: [RESTING, spans("y", "length")],
  },
  "workshop-swaddled-infant": {
    create: () => AutoMovieArchetypeInfant.create({ location: { file: "src/executable/cases/workshopCases.ts", line: 335, column: 19 }, length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1 }),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("x", "head", ["head"]),
    ],
  },
  "workshop-swaddled-infant-with-its-head-fallen-back": {
    create: () => ownInfant({}),
    state: travelEndState("neck"),
    promises: [
      travelPromise("neck"),
      {
        name: "the face turns up as the head falls back",
        read: { type: "angle", from: { site: "mouth", axis: "y" }, to: "y" },
        equals: { read: { type: "dimension", id: "neck" }, times: -1, plus: 90 },
        within: 1e-6,
      },
      {
        name: "the crown falls behind the nape's hand",
        read: { type: "distance", from: { site: "nape" }, to: { site: "head" }, along: "z" },
        most: 0,
      },
      {
        name: "the hand on the back lies where it is stated",
        read: {
          type: "distance",
          from: { parts: ["bundle"], align: { y: "min" } },
          to: { site: "back" },
          along: "y",
        },
        equals: {
          read: { type: "extent", along: "y", parts: ["bundle"] },
          times: 0.7,
        },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownInfant, {
    "workshop-swaddled-infant-held-above-its-back-faulty": [
      { back: 1.1 },
      "Value outside The hand lies on the bundle's back.",
    ],
    "workshop-swaddled-infant-with-a-broken-neck-faulty": [
      { neck: 120 },
      "Value outside The head falls back until the neck ends it.",
    ],
  }),
};
