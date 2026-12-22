import { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { travelEndPromise } from "./internal/travelEndPromise";
import { travelEndState } from "./internal/travelEndState";

type Changes = Partial<
  Record<AutoMovieArchetypeWindowCovering.Dimension, number>
>;

const FILE = "src/executable/cases/windowCoveringCases.ts";
const CURTAIN = AutoMovieArchetypeWindowCovering.REFERENCE.curtain;
const BLINDS = AutoMovieArchetypeWindowCovering.REFERENCE.blinds;

const curtain = (changes: Changes = {}) =>
  AutoMovieArchetypeWindowCovering.create({
    location: { file: FILE, line: 17, column: 3 },
    kind: "curtain",
    ...CURTAIN,
    ...changes,
  });

const blinds = (changes: Changes = {}) =>
  AutoMovieArchetypeWindowCovering.create({
    location: { file: FILE, line: 25, column: 3 },
    kind: "blinds",
    ...BLINDS,
    ...changes,
  });

const refused = (create: IArchetypeCase["create"]): IArchetypeCase => ({
  create,
  refused: true,
});

/** The cloth hangs together: neighbouring pleat faces meet in their fold. */
const folds = (within: number): readonly IArchetypePromise[] =>
  [0, 4, 9].map((ring) => ({
    name: `the left pleat faces ${ring} and ${ring + 1} meet in a fold`,
    read: {
      type: "distance",
      from: { parts: [`left-pleat-${ring}`], align: { x: "max" } },
      to: { parts: [`left-pleat-${ring + 1}`], align: { x: "min" } },
      along: "x",
    },
    equals: 0,
    within,
  }));

/** The clear height below the blind's head rail. */
const underHead = (slat: string): IArchetypePromise["read"] => ({
  type: "distance",
  from: { parts: [slat], align: { y: "max" } },
  to: { parts: ["head-rail"], align: { y: "min" } },
  along: "y",
});

/** What a room needs of a curtain and a venetian blind. */
export const windowCoveringCases: Readonly<Record<string, IArchetypeCase>> = {
  "window-covering-curtain-rest": {
    create: () => curtain(),
    promises: [
      MASS_PROMISE,
      {
        name: "the closed panels meet at the middle",
        read: {
          type: "distance",
          from: { site: "rightDrawEdge" },
          to: { site: "leftDrawEdge" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the closed panels cover their widths",
        read: {
          type: "distance",
          from: { parts: ["right-pleat-10"], align: { x: "min" } },
          to: { parts: ["left-pleat-10"], align: { x: "max" } },
          along: "x",
        },
        equals: 2 * CURTAIN.panelWidth,
        within: 1e-9,
      },
      {
        name: "the closed pleats stand as deep as stated",
        read: { type: "extent", parts: ["left-pleat-5"], along: "z" },
        equals: CURTAIN.pleatDepth + CURTAIN.panelThickness,
        within: 1e-9,
      },
      {
        name: "the panels hang just above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["left-pleat-5"], align: { y: "min" } },
          along: "y",
        },
        least: 0.05,
        most: 0.3,
      },
      {
        name: "the rings hang from the top of the rod",
        read: {
          type: "distance",
          from: { parts: ["left-ring-5"], align: { y: "min" } },
          to: { parts: ["left-pleat-5"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
      ...folds(1e-9),
    ],
  },
  "window-covering-curtain-drawn": {
    create: () => curtain(),
    state: { track: CURTAIN.drawTravel },
    promises: [
      {
        name: "both leading edges draw the same way apart",
        read: {
          type: "distance",
          from: { site: "rightDrawEdge" },
          to: { site: "leftDrawEdge" },
          along: "x",
        },
        equals: 2 * CURTAIN.drawTravel,
        within: 1e-9,
      },
      {
        name: "the outer end of the left panel stays on the rod",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["left-ring-10"] },
          along: "x",
        },
        equals: CURTAIN.panelWidth,
        within: 1e-9,
      },
      {
        name: "the wand travels with the left leading edge",
        read: {
          type: "distance",
          from: { site: "leftDrawEdge" },
          to: { site: "wand" },
          along: "x",
        },
        equals: CURTAIN.hemWidth / 2,
        within: 1e-9,
      },
      {
        name: "the gathered pleats are deeper than the closed ones",
        read: { type: "extent", parts: ["left-pleat-5"], along: "z" },
        least: CURTAIN.pleatDepth * 1.2,
        most: 2 * CURTAIN.wallGap,
      },
      {
        name: "the right pleats gather as the left ones",
        read: { type: "extent", parts: ["right-pleat-5"], along: "z" },
        equals: {
          read: { type: "extent", parts: ["left-pleat-5"], along: "z" },
        },
        within: 1e-9,
      },
      ...folds(CURTAIN.panelThickness),
    ],
  },
  "window-covering-curtain-half-drawn": {
    create: () => curtain(),
    state: { track: CURTAIN.drawTravel / 2 },
    promises: folds(CURTAIN.panelThickness),
  },
  "window-covering-curtain-past-stop": {
    create: () => curtain(),
    state: { track: CURTAIN.drawTravel * 1.1 },
    refused: true,
  },
  "window-covering-curtain-panels-past-rod": refused(() =>
    curtain({ panelWidth: 0.99 }),
  ),
  "window-covering-curtain-hem-under-floor": refused(() =>
    curtain({ mountHeight: 2.03 }),
  ),
  "window-covering-curtain-drawn-too-far": refused(() =>
    curtain({ drawTravel: 0.88 }),
  ),
  "window-covering-curtain-pleats-in-wall": refused(() =>
    curtain({ wallGap: 0.08 }),
  ),
  "window-covering-curtain-long-wand": refused(() =>
    curtain({ wandLength: 2.1 }),
  ),
  "window-covering-curtain-wide-wand": refused(() =>
    curtain({ wandDiameter: 0.05 }),
  ),
  "window-covering-curtain-blinds-dimension": refused(() =>
    curtain({ slatDepth: 0.05 }),
  ),
  "window-covering-blinds-rest": {
    create: () => blinds(),
    promises: [
      MASS_PROMISE,
      {
        name: "the lowered bar hangs a drop below the head rail's top",
        read: {
          type: "distance",
          from: { parts: ["bottom-bar"], align: { y: "min" } },
          to: { parts: ["head-rail"], align: { y: "max" } },
          along: "y",
        },
        equals: BLINDS.drop,
        within: 1e-9,
      },
      {
        name: "the slats hang evenly below the head rail",
        read: {
          type: "distance",
          from: { parts: ["slat-23"] },
          to: { parts: ["slat-24"] },
          along: "y",
        },
        equals: {
          read: {
            type: "distance",
            from: { parts: ["slat-0"] },
            to: { parts: ["slat-1"] },
            along: "y",
          },
        },
        within: 1e-9,
      },
      {
        name: "the level slats let light through",
        read: { type: "gap", from: ["slat-0"], to: ["slat-1"] },
        least: 0.03,
      },
      {
        name: "the tilt wand hangs in front of the slats",
        read: {
          type: "distance",
          from: { parts: ["slat-24"], align: { z: "max" } },
          to: { parts: ["wand"], align: { z: "min" } },
          along: "z",
        },
        least: 0,
      },
      {
        name: "the tilt wand hangs left of the lift cord",
        read: {
          type: "distance",
          from: { site: "liftCord" },
          to: { site: "tiltWand" },
          along: "x",
        },
        least: BLINDS.width / 2,
      },
    ],
  },
  "window-covering-blinds-raised": {
    create: () => blinds(),
    state: travelEndState("lift"),
    promises: [
      travelEndPromise("lift"),
      {
        name: "the stack closes up below the head rail",
        read: underHead("slat-24"),
        equals: BLINDS.stackPitch - BLINDS.slatThickness / 2,
        within: 1e-9,
      },
      {
        name: "the slats lie stacked on one another",
        read: { type: "gap", from: ["slat-0"], to: ["slat-1"] },
        equals: BLINDS.stackPitch - BLINDS.slatThickness,
        within: 1e-6,
      },
      {
        name: "the raised blind takes up only its stack",
        read: underHead("bottom-bar"),
        equals: (BLINDS.slatCount + 1) * BLINDS.stackPitch,
        within: 1e-9,
      },
      {
        name: "the pulled tassel stops above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "liftCord" },
          along: "y",
        },
        least: 0.1,
      },
    ],
  },
  "window-covering-blinds-half-raised": {
    create: () => blinds(),
    state: { cordPull: 0.4 },
    promises: [
      {
        name: "pulling the cord raises the bottom bar as far",
        read: { type: "travel", joint: "lift" },
        equals: 0.4,
        within: 1e-9,
      },
      {
        name: "the lowest slats lie stacked",
        read: { type: "gap", from: ["slat-0"], to: ["slat-1"] },
        equals: BLINDS.stackPitch - BLINDS.slatThickness,
        within: 1e-6,
      },
      {
        name: "the highest slats still hang where they hung",
        read: { type: "travel", joint: "slatLift24" },
        equals: 0,
      },
    ],
  },
  "window-covering-blinds-closed": {
    create: () => blinds(),
    state: { slatTilt: BLINDS.tiltTravel },
    promises: [
      {
        name: "the turned slats overlap and shut the light out",
        read: {
          type: "distance",
          from: { parts: ["slat-1"], align: { y: "min" } },
          to: { parts: ["slat-0"], align: { y: "max" } },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the turned slats do not touch",
        read: { type: "gap", from: ["slat-0"], to: ["slat-1"] },
        least: 0.001,
      },
    ],
  },
  "window-covering-blinds-closed-backward": {
    create: () => blinds(),
    state: travelEndState("slatTilt", "reverse"),
    promises: [travelEndPromise("slat0", "reverse")],
  },
  "window-covering-blinds-past-stop": {
    create: () => blinds(),
    state: { lift: BLINDS.drop },
    refused: true,
  },
  "window-covering-blinds-bar-under-floor": refused(() =>
    blinds({ mountHeight: 1.1 }),
  ),
  "window-covering-blinds-too-many-slats": refused(() =>
    blinds({ slatCount: 240 }),
  ),
  "window-covering-blinds-thick-slats": refused(() =>
    blinds({ slatThickness: 0.006 }),
  ),
  "window-covering-blinds-deep-slats": refused(() =>
    blinds({ slatDepth: 0.06 }),
  ),
  "window-covering-blinds-long-wand": refused(() =>
    blinds({ wandLength: 1.19 }),
  ),
  "window-covering-blinds-thick-wand": refused(() =>
    blinds({ wandDiameter: 0.03 }),
  ),
  "window-covering-blinds-thick-tassel": refused(() =>
    blinds({ tasselDiameter: 0.03 }),
  ),
  "window-covering-blinds-thick-cord": refused(() =>
    blinds({ cordDiameter: 0.02 }),
  ),
  "window-covering-blinds-long-cord": refused(() =>
    blinds({ cordLength: 1.2 }),
  ),
  "window-covering-blinds-tilt-past-upright": refused(() =>
    blinds({ tiltTravel: 120 }),
  ),
  "window-covering-blinds-curtain-dimension": refused(() =>
    blinds({ drawTravel: 0.1 }),
  ),
};
