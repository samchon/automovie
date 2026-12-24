import { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";
import { travelEndState } from "./internal/travelEndState";

type Changes = Partial<
  Record<AutoMovieArchetypeWindowCovering.Dimension, number>
>;

const FILE = "src/executable/cases/windowCoveringCases.ts";
const CURTAIN = AutoMovieArchetypeWindowCovering.REFERENCE.curtain;
const CLOTH = AutoMovieArchetypeWindowCovering.REFERENCE.curtainPanel;
const BLINDS = AutoMovieArchetypeWindowCovering.REFERENCE.blinds;

const curtain = (changes: Changes = {}) =>
  AutoMovieArchetypeWindowCovering.create({
    location: { file: FILE, line: 17, column: 3 },
    kind: "curtain",
    ...CURTAIN,
    ...changes,
  });

/** The curtain on its author's own fittings, six rings a side. */
const fitted = (
  fittings: Partial<AutoMovieArchetypeWindowCovering.ICurtainFittings>,
) =>
  AutoMovieArchetypeWindowCovering.create({
    location: { file: FILE, line: 33, column: 3 },
    kind: "curtain",
    ...CURTAIN,
    spacings: 5,
    fittings,
  });

const blinds = (changes: Changes = {}) =>
  AutoMovieArchetypeWindowCovering.create({
    location: { file: FILE, line: 25, column: 3 },
    kind: "blinds",
    ...BLINDS,
    ...changes,
  });

const cloth = (changes: Changes = {}) =>
  AutoMovieArchetypeWindowCovering.create({
    location: { file: FILE, line: 34, column: 3 },
    kind: "curtainPanel",
    ...CLOTH,
    ...changes,
  });

/** Each pair of neighbouring hooks hangs as far apart along the rod. */
const evenHooks = (apart: number): readonly IArchetypePromise[] =>
  (["left", "right"] as const).flatMap((side) =>
    [0, 4, 9].map((hook) => ({
      name: `the ${side} hooks ${hook} and ${hook + 1} hang evenly`,
      read: {
        type: "distance",
        from: { site: `${side}Hook${side === "left" ? hook : hook + 1}` },
        to: { site: `${side}Hook${side === "left" ? hook + 1 : hook}` },
        along: "x",
      },
      equals: apart,
      within: 1e-9,
    })),
  );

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
        name: "the closed hems meet at the middle",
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
        name: "the closed sides cover their widths",
        read: {
          type: "distance",
          from: { site: "rightHook10" },
          to: { site: "leftHook10" },
          along: "x",
        },
        equals: 2 * CURTAIN.panelWidth,
        within: 1e-9,
      },
      {
        name: "the hems hang just above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftHemFoot" },
          along: "y",
        },
        least: 0.05,
        most: 0.3,
      },
      {
        name: "a hook lies at the lowest point of its ring",
        read: {
          type: "distance",
          from: { parts: ["left-ring-5"], align: { y: "min" } },
          to: { site: "leftHook5" },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
      facingPromise("leftHook5", "y", 180),
      facingPromise("rightHemFoot", "y", 180),
      ...evenHooks((CURTAIN.panelWidth - CURTAIN.hemWidth) / 10),
    ],
  },
  "window-covering-curtain-cloth": {
    create: () => cloth(),
    promises: [
      spanPromise("x", "width"),
      spanPromise("y", "length"),
      spanPromise("z", "thickness"),
      {
        name: "the cloth weighs its area",
        read: { type: "mass" },
        equals: CLOTH.width * CLOTH.length * CLOTH.arealMass,
        within: 1e-9,
      },
      {
        name: "the heading lies at the model's origin",
        read: { type: "distance", from: { at: {} }, to: { site: "heading" } },
        equals: 0,
        within: 1e-9,
      },
      facingPromise("heading", "y", 0),
      facingPromise("lowerHem", "y", 180),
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
        name: "the outermost left hook stays on the rod",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftHook10" },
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
        name: "the gathered rings stand clear of one another",
        read: { type: "gap", from: ["left-ring-4"], to: ["left-ring-5"] },
        least: 0.001,
      },
      ...evenHooks(
        (CURTAIN.panelWidth - CURTAIN.hemWidth - CURTAIN.drawTravel) / 10,
      ),
    ],
  },
  "window-covering-curtain-half-drawn": {
    create: () => curtain(),
    state: { track: CURTAIN.drawTravel / 2 },
    promises: evenHooks(
      (CURTAIN.panelWidth - CURTAIN.hemWidth - CURTAIN.drawTravel / 2) / 10,
    ),
  },
  "window-covering-curtain-of-own-rings": {
    create: () => fitted({ ring: 1.3, tube: 0.15, finial: 1.2, bracket: 0.5 }),
    promises: [
      {
        name: "the sixth hook ends five spacings",
        read: {
          type: "distance",
          from: { site: "leftHook0" },
          to: { site: "leftHook5" },
          along: "x",
        },
        equals: CURTAIN.panelWidth - CURTAIN.hemWidth,
        within: 1e-9,
      },
      {
        name: "a wider ring hangs lower under the rod",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftHook5" },
          along: "y",
        },
        equals: CURTAIN.mountHeight - 2.1 * CURTAIN.rodDiameter,
        within: 1e-9,
      },
      {
        name: "a ring is as wide as its author says",
        read: { type: "extent", parts: ["left-ring-2"], along: "y" },
        equals: 2.9 * CURTAIN.rodDiameter,
        within: 1e-3,
      },
    ],
  },
  "window-covering-curtain-of-tight-rings": {
    create: () => fitted({ ring: 0.55 }),
    refused: "The rod passes through its rings.",
  },
  "window-covering-curtain-past-stop": {
    create: () => curtain(),
    state: { track: CURTAIN.drawTravel * 1.1 },
    refused: true,
  },
  ...refusalCases(curtain, {
    "window-covering-curtain-sides-past-rod": [
      { panelWidth: 0.99 },
      "Both closed sides hang between the ends of the rod.",
    ],
    "window-covering-curtain-hem-under-floor": [
      { mountHeight: 2.03 },
      "below what carries the model",
    ],
    "window-covering-curtain-drawn-too-far": [
      { drawTravel: 0.88 },
      "The gathered rings stand beside one another.",
    ],
    "window-covering-curtain-rings-in-wall": [
      { wallGap: 0.02 },
      "The rings slide clear of the wall.",
    ],
    "window-covering-curtain-long-wand": [
      { wandLength: 2.1 },
      "The wand ends above the bottom of the hem.",
    ],
    "window-covering-curtain-wide-wand": [
      { wandDiameter: 0.05 },
      "The wand hangs in front of the leading hem.",
    ],
  }),
  "window-covering-curtain-blinds-dimension": {
    create: () => curtain({ slatDepth: 0.05 }),
    refused: true,
  },
  "window-covering-curtain-cloth-rod-dimension": {
    create: () => cloth({ hemWidth: 0.04 }),
    refused: true,
  },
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
      travelPromise("lift"),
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
    promises: [travelPromise("slat0", "reverse")],
  },
  "window-covering-blinds-past-stop": {
    create: () => blinds(),
    state: { lift: BLINDS.drop },
    refused: true,
  },
  ...refusalCases(blinds, {
    "window-covering-blinds-bar-under-floor": [
      { mountHeight: 1.1 },
      "bottom-bar reaches",
    ],
    "window-covering-blinds-too-many-slats": [
      { slatCount: 240 },
      "The lowered slats hang farther apart than in the stack.",
    ],
    "window-covering-blinds-thick-slats": [
      { slatThickness: 0.006 },
      "The stacked slats lie on one another.",
    ],
    "window-covering-blinds-deep-slats": [
      { slatDepth: 0.06 },
      "The slats stack below the head rail.",
    ],
    "window-covering-blinds-long-wand": [
      { wandLength: 1.19 },
      "The tilt wand ends above the bottom of the blind.",
    ],
    "window-covering-blinds-thick-wand": [
      { wandDiameter: 0.03 },
      "The tilt wand hangs in front of the slats.",
    ],
    "window-covering-blinds-thick-tassel": [
      { tasselDiameter: 0.03 },
      "The tassel hangs in front of the slats.",
    ],
    "window-covering-blinds-thick-cord": [
      { cordDiameter: 0.02 },
      "The tassel holds the end of the cord.",
    ],
    "window-covering-blinds-long-cord": [
      { cordLength: 1.2 },
      "tassel reaches",
    ],
  }),
  "window-covering-blinds-tilt-past-upright": {
    create: () => blinds({ tiltTravel: 120 }),
    refused: true,
  },
  "window-covering-blinds-curtain-dimension": {
    create: () => blinds({ drawTravel: 0.1 }),
    refused: true,
  },
};
