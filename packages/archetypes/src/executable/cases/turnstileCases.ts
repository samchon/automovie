import { AutoMovieArchetypeTurnstile } from "../../templates/architecture/AutoMovieArchetypeTurnstile";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { faultyCases } from "./internal/faultyCases";

const REFERENCE = AutoMovieArchetypeTurnstile.REFERENCE;
// The three copies share a leaf name. Select each by its full compiled id.
const ARMS = [
  "drawn:rotor:arms[arm0]:arm:arm",
  "drawn:rotor:arms[arm1]:arm:arm",
  "drawn:rotor:arms[arm2]:arm:arm",
] as const;

const tripod = (
  change: Partial<Record<keyof AutoMovieArchetypeTurnstile.IReference["tripod"], number>> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeTurnstile.part({
    kind: "tripod",
    ...REFERENCE.tripod,
    ...change,
  });

const flap = (
  change: Partial<Record<keyof AutoMovieArchetypeTurnstile.IReference["flap"], number>> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeTurnstile.part({
    kind: "flap",
    ...REFERENCE.flap,
    ...change,
  });

/** An author's wider, taller tripod with a longer cabinet: authored sizes. */
const OWN_TRIPOD: Partial<Record<keyof AutoMovieArchetypeTurnstile.IReference["tripod"], number>> = {
  passageWidth: 0.65,
  cabinetWidth: 0.28,
  cabinetHeight: 1.05,
  cabinetLength: 1.4,
  plinthHeight: 0.1,
  lidThickness: 0.012,
  cabinetRecess: 0.02,
  endRadius: 0.14,
  readerInset: 0.05,
  armHeight: 0.88,
  hubReach: 0.07,
  hubDiameter: 0.1,
  armLength: 0.51,
  armDiameter: 0.04,
};

/** An author's lower, square-ended flap gate: authored sizes. */
const OWN_FLAP: Partial<Record<keyof AutoMovieArchetypeTurnstile.IReference["flap"], number>> = {
  passageWidth: 0.9,
  cabinetWidth: 0.18,
  cabinetHeight: 0.95,
  cabinetLength: 1.6,
  plinthHeight: 0.12,
  lidThickness: 0.02,
  cabinetRecess: 0.015,
  endRadius: 0.02,
  readerInset: 0.1,
  leafHeight: 0.5,
  leafClearance: 0.3,
  leafGap: 0.05,
  postDiameter: 0.05,
  bearingHeight: 0.035,
};

/** An arm's middle lies level with the point the three arms meet at. */
const levelArm = (arm: string): IArchetypePromise => ({
  name: `${arm} bars the passage level`,
  read: {
    type: "distance",
    from: { parts: ["body-head"] },
    to: { parts: [arm] },
    along: "y",
  },
  equals: 0,
  within: 1e-6,
});

/** The tripod's turning arms and the flap gate's swinging leaves. */
export const turnstileCases: Readonly<Record<string, IArchetypeCase>> = {
  "turnstile-tripod-rest": {
    create: () => tripod(),
    promises: [
      RESTING_PROMISE,
      levelArm(ARMS[0]),
      {
        name: "the level arm lies at its stated height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "armBar" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "armHeight" } },
        within: 1e-6,
      },
      {
        name: "the level arm runs across the passage from the right cabinet",
        read: { type: "angle", from: { site: "armBar", axis: "x" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
      ...([ARMS[1], ARMS[2]] as const).map(
        (arm): IArchetypePromise => ({
          name: `${arm} hangs below the level arm`,
          read: {
            type: "distance",
            from: { parts: [ARMS[0]] },
            to: { parts: [arm] },
            along: "y",
          },
          most: -0.1,
        }),
      ),
      {
        name: "the card reader lies on top at the entrance end",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "cardReader" },
          along: "z",
        },
        most: -0.1,
      },
    ],
  },
  "turnstile-tripod-pushed": {
    create: () => tripod(),
    state: { "drawn:release": 1, "drawn:barrierArm": 30 },
    promises: [
      {
        name: "a walk toward +Z pushes the level arm forward",
        read: {
          type: "distance",
          from: { parts: ["body-head"] },
          to: { parts: [ARMS[0]] },
          along: "z",
        },
        least: 0.05,
      },
    ],
  },
  "turnstile-tripod-arm-straight-down": {
    create: () => tripod(),
    state: { "drawn:release": 1, "drawn:barrierArm": 60 },
    promises: [
      {
        name: "no arm touches the cabinet it passes",
        read: { type: "gap", from: ARMS, to: ["body-rightCabinet"] },
        least: 0.02,
      },
      {
        name: "no arm touches the floor",
        read: { type: "extent", parts: ARMS, along: "y", end: "min" },
        least: 0.3,
      },
    ],
  },
  "turnstile-tripod-next-arm": {
    create: () => tripod(),
    state: { "drawn:release": 1, "drawn:barrierArm": 120 },
    promises: [levelArm(ARMS[2])],
  },
  "turnstile-flap-rest": {
    create: () => flap(),
    promises: [
      RESTING_PROMISE,
      {
        name: "the closed leaves leave their gap",
        read: {
          type: "distance",
          from: { parts: ["rightPaddleLeaf-pane"], align: { x: "max" } },
          to: { parts: ["leftPaddleLeaf-pane"], align: { x: "min" } },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "leafGap" } },
        within: 1e-9,
      },
      {
        name: "the leaves clear the floor by their stated height",
        read: {
          type: "extent",
          parts: ["leftPaddleLeaf-pane", "rightPaddleLeaf-pane"],
          along: "y",
          end: "min",
        },
        equals: { read: { type: "dimension", id: "leafClearance" } },
        within: 1e-9,
      },
    ],
  },
  "turnstile-flap-open": {
    create: () => flap(),
    state: { "drawn:release": 1, "drawn:leftPaddleLeaf": 90, "drawn:rightPaddleLeaf": 90 },
    promises: [
      ...(["left", "right"] as const).flatMap(
        (side): readonly IArchetypePromise[] => [
          {
            name: `the open ${side} leaf stands beside its cabinet`,
            read: {
              type: "gap",
              from: [`${side}PaddleLeaf-pane`],
              to: [`body-${side}Cabinet`],
            },
            least: 0.01,
          },
          {
            name: `the open ${side} leaf points forward`,
            read: {
              type: "distance",
              from: { parts: [`${side}PaddleLeaf-post`] },
              to: { parts: [`${side}PaddleLeaf-pane`] },
              along: "z",
            },
            least: 0.1,
          },
        ],
      ),
      {
        name: "the open leaves leave the whole corridor free",
        read: {
          type: "distance",
          from: { parts: ["rightPaddleLeaf-pane"], align: { x: "max" } },
          to: { parts: ["leftPaddleLeaf-pane"], align: { x: "min" } },
          along: "x",
        },
        least: { read: { type: "size", site: "passageCorridor", of: "width" } },
      },
    ],
  },
  "turnstile-flap-past-stop": {
    create: () => flap(),
    state: { "drawn:release": 1, "drawn:leftPaddleLeaf": 91 },
    faults: true,
  },
  "turnstile-own-tripod": {
    create: () => tripod(OWN_TRIPOD),
    state: { "drawn:release": 1, "drawn:barrierArm": 60 },
    promises: [
      {
        name: "no arm touches the cabinet it passes",
        read: { type: "gap", from: ARMS, to: ["body-rightCabinet"] },
        least: 0.02,
      },
      {
        name: "no arm touches the floor",
        read: { type: "extent", parts: ARMS, along: "y", end: "min" },
        least: 0.2,
      },
      {
        name: "the held run starts where the arm leaves the hub",
        read: { type: "size", site: "armBar", of: "length" },
        equals: 0.46,
        within: 1e-6,
      },
    ],
  },
  "turnstile-own-flap": {
    create: () => flap(OWN_FLAP),
    promises: [
      RESTING_PROMISE,
      {
        name: "the body starts on its own plinth",
        read: {
          type: "extent",
          parts: ["body-leftCabinet", "body-rightCabinet"],
          along: "y",
          end: "min",
        },
        equals: { read: { type: "dimension", id: "plinthHeight" } },
        within: 1e-9,
      },
      {
        name: "the lid closes the cabinet at its stated height",
        read: {
          type: "extent",
          parts: ["body-leftLid", "body-rightLid"],
          along: "y",
          end: "max",
        },
        equals: { read: { type: "dimension", id: "cabinetHeight" } },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(tripod, {
    "turnstile-arm-past-the-passage": [
      { armLength: 0.55 },
      "The level arm stops short of the passage's far side.",
    ],
    "turnstile-arm-into-the-floor": [
      { armHeight: 0.4 },
      "arm-",
    ],
    "turnstile-arm-through-the-cabinet": [
      { hubReach: 0.046, armDiameter: 0.1 },
      "arm-",
    ],
    "turnstile-head-in-the-cabinet": [{ hubReach: 0.03 }, "head"],
    "turnstile-hub-rooted-above-its-cabinet": [{ armHeight: 0.93 }, "hub"],
    "turnstile-reader-wider-than-its-lid": [{ readerWidth: 0.21 }, "reader"],
    "turnstile-reader-past-its-lid": [{ readerInset: 0.65 }, "reader"],
    "turnstile-round-ends-taller-than-the-body": [
      { endRadius: 0.95 },
      "The body stands between its plinth and its lid.",
    ],
  }),
  ...faultyCases(flap, {
    "turnstile-leaves-taller-than-cabinet": [
      { leafHeight: 0.8 },
      "bearing-high-left",
    ],
    "turnstile-leaves-on-the-floor": [
      { leafClearance: 0.03 },
      "bearing-low-left",
    ],
    "turnstile-leaf-thicker-than-its-post": [
      { leafThickness: 0.05 },
      "leftPaddleLeaf-pane",
    ],
    "turnstile-leaves-without-a-passage": [
      { leafGap: 0.6 },
      "Two leaves reach from their posts to the gap between them.",
    ],
  }),
};
