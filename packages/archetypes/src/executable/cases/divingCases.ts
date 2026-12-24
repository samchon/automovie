import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { WEARABLE_INPUTS } from "./internal/WEARABLE_INPUTS";
import { AutoMovieArchetypeCyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";
import { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";
import { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { refusalCases } from "./internal/refusalCases";

/** At the helmet's front and side, half a millimetre before and past its inner face. */
const HELMET_WALLS = ([
  ["front", "z", "x", WEARABLE_INPUTS.helmet.depth],
  ["side", "x", "z", WEARABLE_INPUTS.helmet.width],
] as const).map(([name, axis, beside, span]) => {
  const inner = span / 2 - WEARABLE_INPUTS.helmet.thickness;
  // The shell's facets meet right ahead and right beside, and a line along a
  // seam has no crossing to count, so the line ends a tenth of a millimetre off.
  return {
    name,
    inside: { y: 1e-4, [axis]: inner - 5e-4, [beside]: 1e-4 },
    through: { y: 1e-4, [axis]: inner + 5e-4, [beside]: 1e-4 },
  };
});

/** Some parts span one of the model's dimensions along one axis. */
function spans(
  along: "x" | "y" | "z",
  dimension: string,
  parts?: readonly string[],
  plus: number = 0,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along, ...(parts ? { parts } : {}) },
    equals: { read: { type: "dimension", id: dimension }, plus },
    within: 1e-9,
  };
}

/** A site lies on one face of a part along one axis. */
function onFace(
  name: string,
  site: string,
  part: string,
  along: "x" | "y" | "z",
  face: "min" | "max" | "center",
): IArchetypePromise {
  return {
    name,
    read: {
      type: "distance",
      from: {
        parts: [part],
        align:
          along === "x" ? { x: face } : along === "y" ? { y: face } : { z: face },
      },
      to: { site },
      along,
    },
    equals: 0,
    within: 1e-9,
  };
}

/** A wide snorkel of an author's sizes. */
function ownSnorkel(change: Partial<AutoMovieArchetypeSnorkel.IParams>) {
  return AutoMovieArchetypeSnorkel.create({
    location: { file: "src/executable/cases/divingCases.ts", line: 60, column: 10 },
    length: 0.42,
    mass: 0.2,
    diameter: 0.028,
    bore: 0.024,
    reach: 0.07,
    ...change,
  });
}

/**
 * Air passes from the mouth along the mouthpiece into the chamber under the
 * barrel, and from there up and out. The mouthpiece ends on the barrel's axis and
 * its slanted rim leans 7% of the tube's diameter over it, so the breath turns
 * past that rim, at 15%, and inside the bore.
 */
function breathes(reach: number, diameter: number): readonly IArchetypePromise[] {
  const past = reach + 0.15 * diameter;
  const turn = { x: 0.768 * past, y: -0.28 * past, z: -0.576 * past };
  return [
    {
      name: "nothing stops the breath from the mouth to the chamber",
      read: { type: "crossings", from: { at: {} }, to: { at: turn } },
      equals: 0,
    },
    {
      name: "nothing stops the breath from the chamber to the open air",
      read: {
        type: "crossings",
        from: { at: turn },
        to: { site: "top", offset: { y: 0.02 } },
      },
      equals: 0,
    },
  ];
}

/** A child's short fin of an author's sizes. */
function ownFin(
  change: Partial<Record<AutoMovieArchetypeSwimFin.Dimension, number>> = {},
) {
  return AutoMovieArchetypeSwimFin.create({
    location: { file: "src/executable/cases/divingCases.ts", line: 112, column: 10 },
    length: 0.22,
    width: 0.16,
    mass: 0.4,
    bladeThickness: 0.005,
    footLength: 0.21,
    footWidth: 0.08,
    footHeight: 0.055,
    wall: 0.004,
    heelReach: 0.03,
    ankleReach: 0.05,
    roofLength: 0.12,
    counterHeight: 0.03,
    ...change,
  });
}

/** A small set for a light diver, every size stated. */
function ownScubaSet(
  change: Partial<Record<AutoMovieArchetypeScubaSet.Dimension, number>> = {},
) {
  return AutoMovieArchetypeScubaSet.create({
    location: { file: "src/executable/cases/divingCases.ts", line: 134, column: 10 },
    length: 0.52,
    diameter: 0.17,
    mass: 13,
    jacketWidth: 0.3,
    jacketHeight: 0.42,
    jacketDepth: 0.05,
    plateDepth: 0.03,
    bandWidth: 0.08,
    bandHeight: 0.04,
    valveDiameter: 0.026,
    valveHeight: 0.04,
    firstDiameter: 0.06,
    hoseDiameter: 0.01,
    hoseSide: 0.14,
    secondDiameter: 0.06,
    secondDepth: 0.035,
    mouthSide: 0.05,
    mouthRise: 0.07,
    mouthReach: 0.18,
    ...change,
  });
}

/** Every piece of a scuba set hangs together from the jacket to the mouth. */
const SCUBA_JOINED: readonly IArchetypePromise[] = (
  [
    ["jacket", "plate"],
    ["plate", "cylinder"],
    ["cylinder", "valve"],
    ["valve", "first-stage"],
    ["first-stage", "hose-1"],
    ["hose-1", "hose-2"],
    ["hose-2", "hose-3"],
    ["hose-3", "second-stage"],
  ] as const
).map(([one, next]) => ({
  name: `the ${one} carries the ${next}`,
  read: { type: "gap", from: [one], to: [next] },
  most: 1e-6,
}));

/** A round town helmet of an author's sizes, its cap thicker than its wall. */
function ownHelmet(
  change: Partial<Record<"domeHeight" | "browHeight" | "domeShare" | "holdShare", number>> = {},
) {
  return AutoMovieArchetypeCyclingHelmet.create({
    location: { file: "src/executable/cases/divingCases.ts", line: 112, column: 10 },
    width: 0.23,
    height: 0.165,
    depth: 0.28,
    mass: 0.4,
    thickness: 0.018,
    holdShare: 0.5,
    browHeight: 0.08,
    domeHeight: 0.14,
    browShare: 0.92,
    domeShare: 0.64,
    topShare: 0.3,
    ...change,
  });
}

/** What follows `;` in a name whose bound stands in for an authored size. */
const ESTIMATE: string = "is authored";

/** The facts that make each piece of diving and riding gear right. */
export const divingCases: Readonly<Record<string, IArchetypeCase>> = {
  "gear-dive-mask": {
    create: () =>
      AutoMovieArchetypeDiveMask.create({
        location: {
          file: "src/executable/cases/divingCases.ts",
          line: 57,
          column: 7,
        },
        ...WEARABLE_INPUTS.diveMask,
      }),
    promises: [
      spans("x", "width", ["lens"]),
      spans("y", "height"),
      {
        name: `the strap passes both sides of the lens; how far ${ESTIMATE}`,
        read: { type: "extent", parts: ["strap"], along: "x" },
        least: { read: { type: "dimension", id: "width" } },
      },
      {
        name: "the face seats behind the lens as deep as stated",
        read: { type: "distance", from: { parts: ["lens"], align: { z: "min" } }, to: { site: "wear" }, along: "z" },
        equals: { read: { type: "dimension", id: "seatDepth" }, times: -1 },
        within: 1e-9,
      },
      ...(["left", "right"] as const).map((side): IArchetypePromise => ({
        name: `the strap is fast to the skirt's ${side}`,
        read: { type: "gap", from: ["strap"], to: [`skirt-${side}`] },
        equals: 0,
        within: 1e-6,
      })),
      {
        name: "nothing stands between the lens and the back of the strap",
        read: { type: "crossings", from: { at: { z: -0.02 } }, to: { at: { z: -0.15 } } },
        equals: 0,
      },
      {
        name: "the strap goes round behind a head",
        read: { type: "crossings", from: { at: { z: -0.15 } }, to: { at: { z: -0.3 } }, parts: ["strap"] },
        least: 1,
      },
    ],
  },
  ...refusalCases((change: Partial<Record<AutoMovieArchetypeDiveMask.Dimension, number>>) =>
    AutoMovieArchetypeDiveMask.create({
      location: { file: "src/executable/cases/divingCases.ts", line: 100, column: 5 },
      ...WEARABLE_INPUTS.diveMask,
      ...change,
    }), {
    "gear-dive-mask-strap-taller-than-its-skirt": [{ strapHeight: 0.1 }, "The strap meets the skirt's sides."],
    "gear-dive-mask-skirt-closed": [{ skirtThickness: 0.045 }, "The skirt is open to the face."],
    "gear-dive-mask-skirt-closed-across": [
      { width: 0.006, height: 0.1, skirtThickness: 0.004 },
      "The skirt is open to the face from side to side.",
    ],
    "gear-dive-mask-seated-behind-its-skirt": [{ seatDepth: 0.05 }, "The face seats inside the skirt."],
  }),
  "gear-dive-mask-of-an-own-size": {
    create: () =>
      AutoMovieArchetypeDiveMask.create({
        location: { file: "src/executable/cases/divingCases.ts", line: 215, column: 7 },
        width: 0.17,
        height: 0.1,
        mass: 0.24,
        lensDepth: 0.02,
        skirtDepth: 0.045,
        skirtThickness: 0.003,
        strapReach: 0.2,
        strapHeight: 0.03,
        strapThickness: 0.002,
        seatDepth: 0.012,
        noseReach: 0.006,
      }),
    promises: [
      spans("x", "width", ["lens"]),
      spans("y", "height"),
      spans("y", "strapHeight", ["strap"]),
      spans("z", "skirtDepth", ["skirt-left"]),
      {
        name: "the face seats behind the lens as deep as stated",
        read: { type: "distance", from: { parts: ["lens"], align: { z: "min" } }, to: { site: "wear" }, along: "z" },
        equals: { read: { type: "dimension", id: "seatDepth" }, times: -1 },
        within: 1e-9,
      },
      {
        name: "the nose is pinched before the lens's middle as far as stated",
        read: { type: "distance", from: { at: {} }, to: { site: "nose" }, along: "z" },
        equals: { read: { type: "dimension", id: "noseReach" } },
        within: 1e-9,
      },
    ],
  },
  "gear-snorkel": {
    create: () =>
      AutoMovieArchetypeSnorkel.create({
        location: {
          file: "src/executable/cases/divingCases.ts",
          line: 82,
          column: 7,
        },
        ...ACCESSORY_INPUTS.snorkel,
      }),
    promises: [
      {
        name: "the top stands the snorkel's length up",
        read: { type: "distance", from: { at: {} }, to: { site: "top" }, along: "y" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      onFace("the top stands plumb over the barrel", "top", "barrel", "x", "center"),
      ...breathes(0.05, 0.022),
      {
        name: `the barrel stands clear beside the mouth; how far ${ESTIMATE}`,
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["barrel"], align: { x: "min" } },
          along: "x",
        },
        least: 0,
      },
    ],
  },
  "gear-snorkel-of-an-own-size": {
    create: () => ownSnorkel({}),
    promises: [
      spans("x", "diameter", ["barrel"]),
      spans("y", "length", ["barrel"]),
      ...breathes(0.07, 0.028),
      {
        name: "the chamber lies fast under the tube",
        read: { type: "gap", from: ["chamber"], to: ["barrel"] },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  ...refusalCases(ownSnorkel, {
    "gear-snorkel-without-a-wall-refused": [
      { bore: 0.028 },
      "Value outside The passage lies inside the tube's wall.",
    ],
    "gear-snorkel-with-a-short-mouthpiece-refused": [
      { reach: 0.02 },
      "Value outside The mouthpiece reaches past the tube's side.",
    ],
    "gear-snorkel-without-a-rise-refused": [
      { length: 0 },
      "Value outside Measured snorkel barrel rise",
    ],
  }),
  "gear-swim-fin": {
    create: () =>
      AutoMovieArchetypeSwimFin.create({
        location: {
          file: "src/executable/cases/divingCases.ts",
          line: 105,
          column: 7,
        },
        ...WEARABLE_INPUTS.swimFin,
      }),
    promises: [
      spans("x", "width", ["blade"]),
      spans("z", "length", ["blade"]),
      {
        name: "the blade begins where the foot pocket ends",
        read: {
          type: "distance",
          from: { parts: ["toe"], align: { z: "max" } },
          to: { parts: ["blade"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "a foot goes in through the opening to the toes",
        read: { type: "crossings", from: { at: { x: 0.01, y: 0.04, z: 0 } }, to: { at: { x: 0.01, y: 0.04, z: 0.24 } } },
        equals: 0,
      },
      {
        name: "the ankle rises out of the pocket",
        read: { type: "crossings", from: { at: { x: 0.01, y: 0.02, z: 0.03 } }, to: { at: { x: 0.01, y: 0.3, z: 0.03 } } },
        equals: 0,
      },
      {
        name: "the ankle seats a foot's height over the sole",
        read: { type: "distance", from: { parts: ["sole"], align: { y: "max" } }, to: { site: "wear" }, along: "y" },
        equals: { read: { type: "dimension", id: "footHeight" } },
        within: 1e-9,
      },
    ],
  },
  "gear-swim-fin-of-an-own-size": {
    create: () => ownFin(),
    promises: [
      spans("x", "width", ["blade"]),
      spans("z", "length", ["blade"]),
      spans("y", "counterHeight", ["counter"]),
      {
        name: "the ankle stands as far from the heel wall as stated",
        read: { type: "distance", from: { parts: ["counter"], align: { z: "max" } }, to: { site: "wear" }, along: "z" },
        equals: { read: { type: "dimension", id: "ankleReach" } },
        within: 1e-9,
      },
      {
        name: "the heel wall stands as far behind the origin as stated",
        read: { type: "distance", from: { at: {} }, to: { parts: ["counter"], align: { z: "max" } }, along: "z" },
        equals: { read: { type: "dimension", id: "heelReach" }, times: -1 },
        within: 1e-9,
      },
      {
        name: "the foot goes in where the roof ends",
        read: { type: "distance", from: { parts: ["roof"], align: { z: "min" } }, to: { site: "opening" }, along: "z" },
        equals: 0,
        within: 1e-9,
      },
      onFace("the blade grows out of the toe at its root", "root", "toe", "z", "max"),
    ],
  },
  ...refusalCases(ownFin, {
    "gear-swim-fin-blade-thicker-than-its-pocket": [{ bladeThickness: 0.1 }, "The blade grows out of the pocket's toe."],
    "gear-swim-fin-roofed-over-the-ankle": [{ roofLength: 0.2 }, "The ankle rises behind the roof."],
    "gear-swim-fin-heel-wall-over-its-pocket": [{ counterHeight: 0.07 }, "The heel wall is no higher than the pocket."],
    "gear-swim-fin-without-a-roof": [{ roofLength: 0 }, "The roof covers the toes."],
  }),
  "gear-scuba-set": {
    create: () =>
      AutoMovieArchetypeScubaSet.create({
        location: {
          file: "src/executable/cases/divingCases.ts",
          line: 131,
          column: 7,
        },
        ...WEARABLE_INPUTS.scubaSet,
      }),
    promises: [
      spans("y", "length", ["cylinder"]),
      spans("x", "diameter", ["cylinder"]),
      // The set hangs behind the diver: the jacket seats on the back.
      onFace("the jacket's back seats on the diver", "wear", "jacket", "z", "min"),
      {
        name: "the jacket's inside is its depth before the plate, as the facade states",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" }, along: "z" },
        equals: { read: { type: "dimension", id: "jacketDepth" }, times: -1 },
        within: 1e-9,
      },
      {
        name: "the mouth takes the second stage 5 cm above half the cylinder's length, as the reference states",
        read: { type: "distance", from: { at: {} }, to: { site: "regulator" }, along: "y" },
        equals: { read: { type: "dimension", id: "length" }, times: 0.5, plus: 0.05 },
        within: 1e-9,
      },
      ...SCUBA_JOINED,
    ],
  },
  "gear-scuba-set-of-an-own-size": {
    create: () => ownScubaSet(),
    promises: [
      spans("y", "length", ["cylinder"]),
      spans("x", "jacketWidth", ["jacket"]),
      spans("y", "jacketHeight", ["jacket"]),
      spans("z", "secondDepth", ["second-stage"]),
      {
        name: "the cylinder stands off the jacket by its plate",
        read: { type: "distance", from: { parts: ["jacket"], align: { z: "max" } }, to: { parts: ["cylinder"], align: { z: "min" } }, along: "z" },
        equals: { read: { type: "dimension", id: "plateDepth" } },
        within: 1e-9,
      },
      onFace("the mouth takes the second stage's back", "regulator", "second-stage", "z", "max"),
      ...SCUBA_JOINED,
    ],
  },
  ...refusalCases(ownScubaSet, {
    "gear-scuba-set-hose-through-its-jacket": [{ jacketHeight: 0.9 }, "hose-2"],
    "gear-scuba-set-valve-wider-than-its-cylinder": [{ valveDiameter: 0.3 }, "valve"],
    "gear-scuba-set-without-a-hose": [{ hoseDiameter: 0 }, "The object has a hoseDiameter."],
  }),
  "gear-cycling-helmet": {
    create: () => AutoMovieArchetypeCyclingHelmet.create({ location: { file: "src/executable/cases/divingCases.ts", line: 135, column: 19 },  ...WEARABLE_INPUTS.helmet }, 1),
    promises: [
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      onFace("the head seats under the dome, a shell below the top", "wear", "shell", "y", "min"),
      ...HELMET_WALLS.flatMap(({ name, inside, through }): IArchetypePromise[] => [
        {
          name: `the head has room up to the stated wall at the ${name}`,
          read: { type: "crossings", from: { at: { y: 1e-4 } }, to: { at: inside } },
          equals: 0,
        },
        {
          name: `the wall is no thinner than stated at the ${name}`,
          read: { type: "crossings", from: { at: { y: 1e-4 } }, to: { at: through } },
          least: 1,
        },
      ]),
      {
        name: "one hand takes each side of the shell",
        read: {
          type: "distance",
          from: { site: "hold" },
          to: { site: "brace" },
          along: "x",
        },
        least: 0.1,
        within: 1e-9,
      },
      {
        name: "the hand on the left side wall mirrors the hand on the right",
        read: { type: "distance", from: { at: {} }, to: { site: "brace" }, along: "x" },
        equals: {
          read: { type: "distance", from: { at: {} }, to: { site: "hold" }, along: "x" },
          times: -1,
        },
        within: 1e-9,
      },
    ],
  },
  "gear-cycling-helmet-of-an-own-size": {
    create: () => ownHelmet(),
    promises: [
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      onFace("the head seats under the cap", "wear", "shell", "y", "min"),
      {
        name: "the head seats at the stated height",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" }, along: "y" },
        equals: { read: { type: "dimension", id: "domeHeight" } },
        within: 1e-9,
      },
      {
        name: "the wall closes to the cap",
        read: { type: "gap", from: ["shell-wall"], to: ["shell"] },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "nothing stands between the rim and the head's seat",
        read: { type: "crossings", from: { at: { x: 1e-3, y: 1e-4, z: 1e-3 } }, to: { at: { x: 1e-3, y: 0.13, z: 1e-3 } } },
        equals: 0,
      },
    ],
  },
  ...refusalCases(ownHelmet, {
    "gear-cycling-helmet-without-a-cap": [{ domeHeight: 0.18 }, "The cap lies over the head."],
    "gear-cycling-helmet-with-its-brow-over-the-dome": [{ browHeight: 0.15 }, "The dome closes over the brow."],
    "gear-cycling-helmet-wider-above": [{ domeShare: 0.95 }, "The shell narrows from the brow to the dome."],
    "gear-cycling-helmet-held-by-its-cap": [
      { holdShare: 0.95 },
      { reason: "No forward material surface on the selected part", at: "hold" },
    ],
  }),
};
