import { PALETTE_SIZES } from "../../internal/handheld-accessories/PALETTE_SIZES";
import { WEARABLE_INPUTS } from "./internal/WEARABLE_INPUTS";
import { WRIST_INPUTS } from "./internal/WRIST_INPUTS";
import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { AutoMovieArchetypeComb } from "../../templates/props/AutoMovieArchetypeComb";
import { AutoMovieArchetypeArmour } from "../../templates/weapons/AutoMovieArchetypeArmour";
import { AutoMovieArchetypeClipboard } from "../../templates/props/AutoMovieArchetypeClipboard";
import { AutoMovieArchetypeFingerRing } from "../../templates/props/AutoMovieArchetypeFingerRing";
import { AutoMovieArchetypeHandcuffs } from "../../templates/props/AutoMovieArchetypeHandcuffs";
import { AutoMovieArchetypeLighter } from "../../templates/props/AutoMovieArchetypeLighter";
import { AutoMovieArchetypeLipstick } from "../../templates/props/AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeMedal } from "../../templates/props/AutoMovieArchetypeMedal";
import { AutoMovieArchetypeNecklace } from "../../templates/props/AutoMovieArchetypeNecklace";
import { AutoMovieArchetypePalette } from "../../templates/props/AutoMovieArchetypePalette";
import { AutoMovieArchetypeSpectacles } from "../../templates/props/AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeWatch } from "../../templates/props/AutoMovieArchetypeWatch";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";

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

/** Two parts meet face to face along one axis. */
function meets(
  lower: string,
  upper: string,
  along: "y" | "z" = "y",
): IArchetypePromise {
  return {
    name: `the ${upper} sits on the ${lower}`,
    read: {
      type: "distance",
      from: { parts: [lower], align: { [along]: "max" } },
      to: { parts: [upper], align: { [along]: "min" } },
      along,
    },
    equals: 0,
    within: 1e-9,
  };
}

/** A clip lies on its board between its cheeks, ready for a thumb. */
const CLIP_ON_BOARD: readonly IArchetypePromise[] = [
  meets("board", "clip"),
  meets("board", "cheekLeft"),
  meets("board", "cheekRight"),
  {
    name: "the clip's tail ends over the far edge",
    read: {
      type: "distance",
      from: { parts: ["board"], align: { z: "min" } },
      to: { site: "clipLever" },
      along: "z",
    },
    equals: 0,
    within: 1e-9,
  },
  {
    name: "the thumb presses the clip above its hinge",
    read: {
      type: "distance",
      from: { site: "clip" },
      to: { site: "clipLever" },
      along: "y",
    },
    least: 0.001,
  },
];

/** A slim lipstick of an author's sizes. */
function ownLipstick(change: Partial<AutoMovieArchetypeLipstick.IParams>) {
  return AutoMovieArchetypeLipstick.part({
    ...CARE_INPUTS.lipstick, kg: CARE_INPUTS.lipstick.mass,
    tipDiameter: 0.011,
    exposure: 0.018,
    width: 0.018,
    caseLength: 0.08,
    baseLength: 0.025,
    turn: 540,
    ...change,
  });
}

/** A thumb comes up through the palette. */
const THUMB_PASSES: IArchetypePromise = {
  name: "the thumb passes through the board",
  read: {
    type: "crossings",
    from: { site: "grip", offset: { y: 0.02 } },
    to: { site: "grip", offset: { y: -0.03 } },
    parts: ["board"],
  },
  equals: 0,
};

/** A choker of an author's sizes. */
function ownNecklace(change: Partial<AutoMovieArchetypeNecklace.IParams>) {
  return AutoMovieArchetypeNecklace.part({
    kind: "chain",
    length: 0.38,
    breadth: 0.1,
    disc: 0.02,
    kg: change.mass ?? 0.03,
    thread: 0.002,
    hold: 60,
    claspLength: 0.016,
    ...change,
  });
}

/** A large palette of an author's sizes. */
function ownPalette(change: Partial<AutoMovieArchetypePalette.IParams>) {
  return AutoMovieArchetypePalette.part({
    kind: "palette",
    fixed: { width: 0.5, depth: 0.36, thickness: 0.006, inset: 0.05, thumbHole: 0.03, mass: 0.42 },
    ...change,
  });
}

/** A small board with an author's own sizes. */
function ownClipboard(change: Partial<AutoMovieArchetypeClipboard.IParams>) {
  return AutoMovieArchetypeClipboard.part({
    size: { width: 0.17, length: 0.23, thickness: 0.004, mass: 0.12 },
    ...change,
  });
}

/** A small school medal of an author's sizes. */
function ownMedal(change: Partial<AutoMovieArchetypeMedal.IParams>) {
  return AutoMovieArchetypeMedal.part({
    diameter: 0.05,
    ribbon: 0.38,
    kg: change.mass ?? 0.09,
    ribbonWidth: 0.022,
    ribbonThickness: 0.0008,
    slack: 0.004,
    thickness: 0.003,
    holdHeight: 0.05,
    ...change,
  });
}

/** A pair of small cuffs on a long chain, of an author's sizes. */
function ownHandcuffs(change: Partial<AutoMovieArchetypeHandcuffs.IOwnParams>) {
  return AutoMovieArchetypeHandcuffs.part({
    perimeter: 0.14,
    chain: 0.38,
    kg: change.mass ?? 0.33,
    strand: 0.003,
    link: 0.002,
    boxLength: 0.018,
    boxHeight: 0.013,
    boxWidth: 0.03,
    slotDepth: 0.012,
    play: 0.0005,
    opening: 90,
    tightening: 8,
    ...change,
  });
}

/** The facts that make each worn or carried personal thing right. */
export const personalCases: Readonly<Record<string, IArchetypeCase>> = {
  "personal-watch": {
    create: () => asPartCase("case", AutoMovieArchetypeWatch.part({ ...WEARABLE_INPUTS.watch }), { seed: 1 }),
    promises: [
      RESTING,
      spans("z", "depth", ["strap"]),
      spans("x", "width", ["case"]),
      spans("y", "height", ["case"]),
      meets("strap", "case"),
    ],
  },
  "personal-spectacles": {
    create: () => asPartCase("case", AutoMovieArchetypeSpectacles.part({ ...WEARABLE_INPUTS.spectacles, kg: WEARABLE_INPUTS.spectacles.mass }), { seed: 1 }),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      {
        name: "the temples run back its depth from the front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftTemple", "rightTemple"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "depth" }, times: -1 },
        within: 1e-9,
      },
    ],
  },
  "personal-finger-ring": {
    create: () => AutoMovieArchetypeFingerRing.part({ circumference: 0.058, wire: 0.002, kg: 0.005 }),
    promises: [
      {
        // The band is faceted, so the law is read on the wire's centreline.
        name: "the wire lies half its thickness outside the finger's round",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "circumference" },
          times: 1 / (2 * Math.PI),
          plus: 0.001,
        },
        within: 1e-9,
      },
    ],
  },
  "personal-medal": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeMedal.part(
        {
        }), { seed: 1 }),
    promises: [
      spans("y", "ribbon", ["ribbon"]),
      spans("x", "diameter", ["disc"]),
      meets("disc", "ribbon"),
      {
        name: "the ribbon hangs from the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["ribbon"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-medal-of-an-own-size": {
    create: () => ownMedal({}),
    promises: [
      spans("y", "ribbon", ["ribbon"]),
      spans("x", "ribbonWidth", ["ribbon"]),
      spans("x", "diameter", ["disc"]),
      spans("z", "thickness", ["disc"]),
      meets("disc", "ribbon"),
      {
        name: "nothing but the opening lies between the two strands",
        read: {
          type: "crossings",
          from: { at: { y: -0.19, z: -0.0019 } },
          to: { at: { y: -0.19, z: 0.0019 } },
          parts: ["ribbon"],
        },
        equals: 0,
      },
      ...placedAt("grip", { y: -0.33, z: 0 }),
      ...placedAt("nape", { y: -0.0008 }),
      ...placedAt("wear", { y: -0.405, z: -0.0015 }),
    ],
  },
  ...faultyCases(ownMedal, {
    "personal-medal-without-a-disc-faulty": [
      { thickness: 0 },
      "The object has a thickness.",
    ],
    "personal-medal-pinched-at-its-nape-faulty": [
      { holdHeight: 0.2 },
      "The pinch lies on the lower half of the loop.",
    ],
  }),
  "personal-clipboard": {
    create: () => asPartCase("case", AutoMovieArchetypeClipboard.part({ }), { seed: 1 }),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "thickness", ["board"]),
      spans("z", "length"),
      ...CLIP_ON_BOARD,
      {
        name: "the grip is at the near edge",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-clipboard-of-an-own-size-opened": {
    create: () => ownClipboard({}),
    state: travelEndState("clip"),
    promises: [
      spans("x", "width"),
      spans("z", "length"),
      spans("x", "clipWidth", ["clip"]),
      {
        name: "the pressed tail lies on the board",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { parts: ["clip"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the jaw opens for a stack of paper",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { site: "clipJaw" },
          along: "y",
        },
        least: 0.02,
      },
    ],
  },
  ...faultyCases(ownClipboard, {
    "personal-clipboard-with-a-wide-clip-faulty": [
      { clip: { clipWidth: 0.2 } },
      "Value outside The clip is narrower than its board.",
    ],
    "personal-clipboard-with-a-long-jaw-faulty": [
      { clip: { clipLength: 0.3 } },
      "Value outside The clip's jaw lies on the board.",
    ],
    "personal-clipboard-with-a-short-tail-faulty": [
      { clip: { clipTail: 0.005 } },
      "Value outside The clip's tail reaches down to the board.",
    ],
  }),
  "personal-lipstick": {
    create: () => asPartCase("case", AutoMovieArchetypeLipstick.part({ ...CARE_INPUTS.lipstick, kg: CARE_INPUTS.lipstick.mass }), { seed: 1 }),
    promises: [RESTING, spans("x", "width"), spans("z", "length")],
  },
  "personal-lipstick-turned-in": {
    create: () => ownLipstick({}),
    state: travelEndState("twist"),
    promises: [
      spans("x", "width"),
      travelPromise("twist"),
      {
        name: "the bullet's tip lies in the case's mouth",
        read: {
          type: "distance",
          from: { parts: ["case"], align: { z: "max" } },
          to: { site: "face" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the bullet slides clear of the case's wall",
        read: { type: "gap", from: ["bullet"], to: ["case"] },
        least: 0.0005,
      },
    ],
  },
  "personal-lipstick-capped": {
    create: () => ownLipstick({ capLength: 0.032 }),
    promises: [
      RESTING,
      spans("z", "length"),
      {
        name: "the cap keeps clear of the bullet",
        read: { type: "gap", from: ["bullet"], to: ["cap", "capEnd"] },
        least: 0.0005,
      },
      {
        name: "the hand draws the cap by its whole wall",
        read: { type: "size", site: "capGrip", of: "length" },
        equals: { read: { type: "extent", along: "z", parts: ["cap"] } },
        within: 1e-9,
      },
    ],
  },
  "personal-lipstick-with-its-cap-drawn-off": {
    create: () => ownLipstick({ capLength: 0.032 }),
    state: travelEndState("cap"),
    promises: [
      {
        name: "the cap has left the bullet",
        read: {
          type: "distance",
          from: { parts: ["bullet"], align: { z: "max" } },
          to: { parts: ["cap"], align: { z: "min" } },
          along: "z",
        },
        least: 0.001,
      },
    ],
  },
  ...faultyCases(ownLipstick, {
    "personal-lipstick-with-a-bullet-longer-than-its-bore-faulty": [
      { exposure: 0.06 },
      "Value outside The bullet turns down into its case.",
    ],
    "personal-lipstick-with-a-short-cap-faulty": [
      { capLength: 0.01 },
      "Value outside The cap covers the bullet.",
    ],
    "personal-lipstick-with-a-thick-bullet-faulty": [
      { tipDiameter: 0.02 },
      "Value outside The bullet fits inside the case.",
    ],
  }),
  "personal-necklace": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeNecklace.part(
        {
          kind: "chain",
        }), { seed: 1 }),
    promises: [
      {
        name: "the pendant hangs on the midline at the loop's front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the chain's thread runs on its drawn breadth",
        // The faceted thread lies within its radius of the centreline, and the
        // pendant is narrower than the loop.
        read: { type: "extent", along: "x" },
        least: { read: { type: "dimension", id: "breadth" } },
        most: { read: { type: "dimension", id: "breadth" }, plus: 0.003 },
        within: 1e-9,
      },
    ],
  },
  "personal-necklace-of-an-own-size-unclasped": {
    create: () => ownNecklace({}),
    state: travelEndState("clasp"),
    promises: [
      travelPromise("clasp"),
      {
        name: "the clasp is as long as stated",
        read: { type: "extent", parts: ["claspBody"], along: "x" },
        equals: { read: { type: "dimension", id: "claspLength" } },
        within: 1e-9,
      },
      {
        name: "a finger and a thumb close on the thread",
        read: { type: "size", site: "leftGrip", of: "aperture" },
        equals: { read: { type: "dimension", id: "thread" }, times: 2 },
        within: 1e-9,
      },
      {
        name: "the pendant is as wide as stated",
        read: { type: "extent", parts: ["pendant"], along: "x" },
        equals: { read: { type: "dimension", id: "disc" } },
        within: 1e-9,
      },
    ],
  },
  "personal-neck-medal-that-opens": {
    create: () =>
      ownNecklace({ kind: "ribbon", disc: 0.05, form: { clasp: AutoMovieArchetypeNecklace.CLASP }, discThickness: 0.003 }),
    state: travelEndState("clasp"),
    promises: [
      travelPromise("clasp"),
      {
        name: "the medal is as thick as stated",
        read: { type: "extent", parts: ["pendant"], along: "y" },
        equals: { read: { type: "dimension", id: "discThickness" } },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownNecklace, {
    "personal-necklace-with-a-thread-as-thick-as-its-loop": [
      { thread: 0.06 },
      "The thread is thinner than the loop is wide.",
    ],
    "personal-necklace-held-at-its-front": [
      { hold: 180 },
      "The two holds lie on either side of the back.",
    ],
    "personal-necklace-with-an-empty-clasp": [
      { claspLength: 0 },
      "A chain has a clasp.",
    ],
    "personal-neck-medal-with-a-clasp": [
      { kind: "ribbon" },
      OTHER_KIND_REASON,
    ],
  }),
  "personal-palette": {
    create: () =>
      AutoMovieArchetypePalette.part({
        kind: "palette",
      }),
    promises: [
      spans("x", "width"),
      spans("z", "depth"),
      {
        name: "the thumb holds the board 4 cm in from its -X edge, as the facade states",
        read: {
          type: "distance",
          from: { parts: null, align: { x: "min" } },
          to: { site: "grip" },
          along: "x",
        },
        equals: PALETTE_SIZES.palette.inset,
        within: 1e-9,
      },
      THUMB_PASSES,
    ],
  },
  "personal-palette-of-an-own-size": {
    create: () => ownPalette({}),
    promises: [
      spans("x", "width"),
      spans("z", "depth"),
      spans("y", "thickness"),
      {
        name: "the thumb holds the board the stated way in from its edge",
        read: {
          type: "distance",
          from: { parts: null, align: { x: "min" } },
          to: { site: "grip" },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "inset" } },
        within: 1e-9,
      },
      THUMB_PASSES,
    ],
  },
  ...faultyCases(ownPalette, {
    "personal-palette-with-a-hole-over-its-edge-faulty": [
      { fixed: { thumbHole: 0.06 } },
      "Value outside Wood stays round the thumb hole.",
    ],
    "personal-palette-without-a-face-faulty": [
      { fixed: { held: 0.4 } },
      "Value outside The hand leaves a working face.",
    ],
    "personal-palette-held-on-its-face-faulty": [
      { fixed: { inset: 0.12 } },
      "Value outside The hold lies in the band left to the hand.",
    ],
    "personal-palette-without-its-thumb-hole-faulty": [
      { form: { hole: false } },
      OTHER_KIND_REASON,
    ],
    "personal-cloth-with-a-thumb-hole-faulty": [
      { kind: "cloth", fixed: { thumbHole: 0.02 } },
      OTHER_KIND_REASON,
    ],
  }),
  "personal-sewing-cloth": {
    create: () =>
      AutoMovieArchetypePalette.part({
        kind: "cloth",
      }),
    promises: [spans("x", "width"), spans("z", "depth")],
  },
  "personal-ceremonial-ribbon": {
    create: () =>
      AutoMovieArchetypePalette.part({
        kind: "ribbon",
      }),
    promises: [spans("x", "width"), spans("z", "depth")],
  },
  "personal-armour-cuirass": {
    create: () => asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "cuirass", model: "met23084" }), { seed: 1 }),
    promises: [
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      {
        name: "the wear socket sits at the model origin",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" } },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-armour-close-helmet": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "closedHelmet", model: "met26508", thickness: 0.0015 }), { seed: 1 }),
    promises: [
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
    ],
  },
  "personal-armour-close-helmet-raised": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "closedHelmet", model: "met26508", thickness: 0.0015 }), { seed: 1 }),
    state: travelEndState("visor"),
    promises: [
      travelPromise("visor"),
    ],
  },
  "personal-armour-visor-in-its-crown-faulty": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({
        kind: "closedHelmet",
        model: "met26508",
        thickness: 0.0015,
        build: { visor: { proud: 1.003, temple: 10, pin: 0.006, lift: 70 } },
      }), { seed: 1 }),
    faults: true,
  },
  "personal-armour-sallet-visor": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "openHelmet", model: "met25388", thickness: 0.0015 }), { seed: 1 }),
    promises: [
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      partReaches("visor", "y", "min", -0.133479, 1e-6),
    ],
  },
  "personal-armour-armet-own-rim": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "closedHelmet", model: "met23232", thickness: 0.0015, build: { rim: 50, brow: -20 } }), { seed: 1 }),
    promises: [
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
    ],
  },
  "personal-armour-cabasset-own-crown": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "brimmedHelmet", model: "met26512", thickness: 0.0015, build: { crown: 0.4 } }), { seed: 1 }),
    promises: [
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      partReaches("bowl", "x", "max", 0.09524),
    ],
  },
  "personal-armour-cuirass-open": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({
        kind: "cuirass", model: "met23084", thickness: 0.002,
        build: {
          torso: { neck: 0.4, shoulder: 0.2, arm: 0.4, spread: 1 / 3 },
          opening: { cuirass: 90, limb: 120 },
        },
      }), { seed: 1 }),
    state: travelEndState("open"),
    promises: [
      travelPromise("open"),
      partReaches("front", "z", "max", 0.4705),
      partReaches("front", "y", "max", 0.1125),
      partReaches("left", "y", "max", 0.0375),
    ],
  },
  "personal-armour-gauntlet-closed": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({
        kind: "gauntlet", model: "met23255", thickness: 0.0015, side: "right",
        build: {
          hand: {
            cuff: 0.4, palm: 0.6, depth: 0.7, thumb: 0.3, fingerBend: 90, thumbBend: 50,
          },
        },
      }), { seed: 1 }),
    state: travelEndState({ fingers: "travel", thumb: "travel" }),
    promises: [
      travelPromise("fingers"),
      travelPromise("thumb"),
      partReaches("cuff", "y", "min", 0.0294),
      ...placedAt("fingers", { x: 0.073, y: -0.0294 }),
      partReaches("fingers", "y", "min", -0.1754),
      partReaches("fingertips", "x", "max", 0.1906),
    ],
  },
  "personal-armour-gauntlet-left": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "gauntlet", model: "met23256", thickness: 0.0015 }), { seed: 1 }),
    promises: [
      spans("y", "height"),
      ...placedAt("fingers", { x: -0.0635 }),
      ...placedAt("thumb", { x: -0.03175 }),
    ],
  },
  "personal-armour-greave-open": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({
        kind: "greave", model: "met22970", thickness: 0.0015, side: "right",
        build: { opening: { cuirass: 100, limb: 90 } },
      }), { seed: 1 }),
    state: travelEndState("open"),
    promises: [
      travelPromise("open"),
      partReaches("guard-back", "z", "min", -0.127),
      partReaches("guard-back", "x", "min", -0.1205),
      partReaches("guard", "z", "max", 0.057),
    ],
  },
  "personal-armour-cuisse-own-form": {
    create: () =>
      AutoMovieArchetypeArmour.part({
        form: { shell: "limb", segment: "upperLeg" }, side: "right",
        height: 0.3, width: 0.19, depth: 0.2, thickness: 0.0015, kg: 1.2,
      }),
    state: travelEndState("open"),
    promises: [
      travelPromise("open"),
      partReaches("guard", "x", "max", 0.095),
      partReaches("guard", "z", "max", 0.1),
      partReaches("guard", "y", "min", -0.15),
    ],
  },
  "personal-armour-vambrace-open": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "vambrace", model: "met24896", thickness: 0.0015 }), { seed: 1 }),
    state: travelEndState("open"),
    promises: [
      travelPromise("open"),
      ...placedAt("open", { x: 0.057, z: 0 }),
    ],
  },
  "personal-costume-cuirass": {
    create: () => asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "cuirass", model: "met23084" }), { seed: 1 }),
    promises: [
      spans("y", "height"),
      {
        name: "the wear socket sits at the model origin",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" } },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-costume-gauntlet": {
    create: () => asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "gauntlet", thickness: 0.0015 }), { seed: 1 }),
    promises: [
      spans("y", "height"),
      {
        name: "the wear socket sits at the model origin",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" } },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-costume-greave": {
    create: () => asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "greave", thickness: 0.0015 }), { seed: 1 }),
    promises: [
      spans("y", "height"),
      {
        name: "the wear socket sits at the model origin",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" } },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-costume-helmet": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "openHelmet", thickness: 0.002 }), { seed: 1 }),
    promises: [
      spans("y", "height"),
      {
        name: "the wear socket sits at the model origin",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" } },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-costume-mail": {
    create: () => asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "mail", depth: 0.28 }), { seed: 1 }),
    promises: [
      spans("y", "height"),
      {
        name: "the wear socket sits at the model origin",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" } },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-costume-vambrace": {
    create: () => asPartCase("case", AutoMovieArchetypeArmour.part({ kind: "vambrace", thickness: 0.0015 }), { seed: 1 }),
    promises: [
      spans("y", "height"),
      {
        name: "the wear socket sits at the model origin",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" } },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-comb-with-its-length-ahead": {
    create: () => asPartCase("case", AutoMovieArchetypeComb.part({ ...CARE_INPUTS.comb, kg: CARE_INPUTS.comb.mass }), { seed: 1 }),
    promises: [
      spans("z", "length"),
      spans("y", "width"),
      spans("x", "thickness"),
    ],
  },
  "personal-watch-with-its-dial-up": {
    create: () => asPartCase("case", AutoMovieArchetypeWatch.part({ ...WEARABLE_INPUTS.watch }), { seed: 1 }),
    promises: [
      RESTING,
      {
        name: "the watch dial faces up",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "personal-smoking-lighter": {
    create: () => asPartCase("case", AutoMovieArchetypeLighter.part({}), { seed: 1 }),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("x", "width", ["body"]),
      spans("z", "diameter", ["body"]),
    ],
  },
  "personal-handcuffs": {
    create: () => asPartCase("case", AutoMovieArchetypeHandcuffs.part({ ...WRIST_INPUTS["700C"] }), { seed: 1 }),
    promises: [
      RESTING,
      spans("x", "length"),
      {
        name: "each cuff's single strand opens through its 180 degree swing",
        read: { type: "size", site: "swing", of: "travel" },
        equals: 180,
        within: 1e-9,
      },
    ],
  },
  "personal-handcuffs-opened": {
    create: () => AutoMovieArchetypeHandcuffs.part({ ...WRIST_INPUTS["700C"] }),
    state: travelEndState({ swing: "travel", linkedSwing: "travel" }),
    promises: [
      travelPromise("swing"),
      travelPromise("linkedSwing"),
      ...(["worn", "linked"] as const).map(
        (cuff): IArchetypePromise => ({
          name: `the ${cuff} strand has left its lock box for a wrist to go in`,
          read: { type: "gap", from: [`${cuff}Single`], to: [`${cuff}Box`] },
          least: 0.05,
        }),
      ),
    ],
  },
  "personal-handcuffs-tightened": {
    create: () => AutoMovieArchetypeHandcuffs.part({ ...WRIST_INPUTS["700C"] }),
    state: travelEndState({ swing: "reverse", linkedSwing: "reverse" }),
    promises: [
      travelPromise("swing", "reverse"),
      travelPromise("linkedSwing", "reverse"),
      ...(["worn", "linked"] as const).map(
        (cuff): IArchetypePromise => ({
          name: `the ${cuff} strand slides between the fixed two without touching them`,
          read: {
            type: "gap",
            from: [`${cuff}Single`],
            to: [`${cuff}Double`, `${cuff}DoubleUnder`],
          },
          equals: { read: { type: "dimension", id: "play" } },
          within: 1e-6,
        }),
      ),
    ],
  },
  "personal-handcuffs-of-an-own-size": {
    create: () => ownHandcuffs({}),
    state: travelEndState("swing"),
    promises: [
      travelPromise("swing"),
      spans("y", "boxHeight", ["wornBox"]),
      spans("x", "boxLength", ["linkedBox"]),
      spans("z", "boxWidth", ["linkedBox"]),
      {
        name: "the chain keeps the lock boxes its length apart",
        read: {
          type: "distance",
          from: { parts: ["wornBox"], align: { x: "max" } },
          to: { parts: ["linkedBox"], align: { x: "min" } },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "chain" } },
        within: 1e-9,
      },
      {
        name: "a key goes in from above",
        read: { type: "angle", from: { site: "linkedKeyhole", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  ...faultyCases(ownHandcuffs, {
    "personal-handcuffs-with-strands-thicker-than-their-lock-faulty": [
      { strand: 0.007 },
      "The fixed strands lie above and below the swinging one.",
    ],
    "personal-handcuffs-with-a-slot-through-the-lock-faulty": [
      { slotDepth: 0.02 },
      "The slot ends inside the lock box.",
    ],
    "personal-handcuffs-with-a-shallow-slot-faulty": [
      { slotDepth: 0.004 },
      "wornSingle",
    ],
    "personal-handcuffs-without-a-mass-faulty": [
      { mass: 0 },
      "The pair has a mass.",
    ],
  }),
};
