import { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const FILE = "src/executable/cases/turnstileCases.ts";
const REFERENCE = AutoMovieArchetypeTurnstile.REFERENCE;
const ARMS = ["arm-0", "arm-1", "arm-2"] as const;

const tripod = (
  change: Partial<AutoMovieArchetypeTurnstile.IReference<"tripod">> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeTurnstile.create({
    location: { file: FILE, line: 13, column: 3 },
    kind: "tripod",
    ...REFERENCE.tripod,
    ...change,
  });

const flap = (
  change: Partial<AutoMovieArchetypeTurnstile.IReference<"flap">> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeTurnstile.create({
    location: { file: FILE, line: 23, column: 3 },
    kind: "flap",
    ...REFERENCE.flap,
    ...change,
  });

/** An arm's middle lies level with the point the three arms meet at. */
const levelArm = (arm: string): IArchetypePromise => ({
  name: `${arm} bars the passage level`,
  read: {
    type: "distance",
    from: { parts: ["head"] },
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
      levelArm("arm-0"),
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
      ...(["arm-1", "arm-2"] as const).map(
        (arm): IArchetypePromise => ({
          name: `${arm} hangs below the level arm`,
          read: {
            type: "distance",
            from: { parts: ["arm-0"] },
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
    state: { barrierArm: 30 },
    promises: [
      {
        name: "a walk toward +Z pushes the level arm forward",
        read: {
          type: "distance",
          from: { parts: ["head"] },
          to: { parts: ["arm-0"] },
          along: "z",
        },
        least: 0.05,
      },
    ],
  },
  "turnstile-tripod-arm-straight-down": {
    create: () => tripod(),
    state: { barrierArm: 60 },
    promises: [
      {
        name: "no arm touches the cabinet it passes",
        read: { type: "gap", from: ARMS, to: ["cabinet-right"] },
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
    state: { barrierArm: 120 },
    promises: [levelArm("arm-2")],
  },
  "turnstile-flap-rest": {
    create: () => flap(),
    promises: [
      RESTING_PROMISE,
      {
        name: "the closed leaves leave their gap",
        read: {
          type: "distance",
          from: { parts: ["leaf-right"], align: { x: "max" } },
          to: { parts: ["leaf-left"], align: { x: "min" } },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "leafGap" } },
        within: 1e-9,
      },
      {
        name: "the leaves clear the floor by their stated height",
        read: {
          type: "extent",
          parts: ["leaf-left", "leaf-right"],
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
    state: { leftPaddleLeaf: 90, rightPaddleLeaf: 90 },
    promises: [
      ...(["left", "right"] as const).flatMap(
        (side): readonly IArchetypePromise[] => [
          {
            name: `the open ${side} leaf stands beside its cabinet`,
            read: {
              type: "gap",
              from: [`leaf-${side}`],
              to: [`cabinet-${side}`],
            },
            least: 0.01,
          },
          {
            name: `the open ${side} leaf points forward`,
            read: {
              type: "distance",
              from: { parts: [`post-${side}`] },
              to: { parts: [`leaf-${side}`] },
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
          from: { parts: ["leaf-right"], align: { x: "max" } },
          to: { parts: ["leaf-left"], align: { x: "min" } },
          along: "x",
        },
        least: { read: { type: "size", site: "passageCorridor", of: "width" } },
      },
    ],
  },
  "turnstile-flap-past-stop": {
    create: () => flap(),
    state: { leftPaddleLeaf: 91 },
    refused: true,
  },
  "turnstile-arm-past-the-passage": {
    create: () => tripod({ armLength: 0.55 }),
    refused: true,
  },
  "turnstile-arm-through-the-cabinet": {
    create: () => tripod({ hubReach: 0.046, armDiameter: 0.1 }),
    refused: true,
  },
  "turnstile-leaves-taller-than-cabinet": {
    create: () => flap({ leafHeight: 2 }),
    refused: true,
  },
  "turnstile-leaf-thicker-than-its-post": {
    create: () => flap({ leafThickness: 0.05 }),
    refused: true,
  },
};
