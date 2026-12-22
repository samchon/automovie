import { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const REFERENCE = AutoMovieArchetypeTurnstile.REFERENCE;

/** The tripod's turning arms and the flap gate's swinging leaves. */
export const turnstileCases: Readonly<Record<string, IArchetypeCase>> = {
  "turnstile-tripod-rest": {
    create: () =>
      AutoMovieArchetypeTurnstile.create({
        location: { file: "src/executable/cases/turnstileCases.ts", line: 11, column: 7 },
        kind: "tripod",
        ...REFERENCE.tripod,
      }),
    promises: [
      RESTING_PROMISE,
      {
        name: "the passage is as wide as stated",
        read: { type: "size", site: "passageCorridor", of: "width" },
        equals: { read: { type: "dimension", id: "passageWidth" } },
        within: 1e-9,
      },
      {
        name: "the level arm stands at a right angle to the floor's normal",
        read: { type: "angle", from: { site: "armBar", axis: "x" }, to: "y" },
        equals: 90,
        within: 1e-6,
      },
      {
        name: "the level arm reaches across toward +X",
        read: { type: "angle", from: { site: "armBar", axis: "x" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "turnstile-tripod-turned": {
    create: () =>
      AutoMovieArchetypeTurnstile.create({
        location: { file: "src/executable/cases/turnstileCases.ts", line: 40, column: 7 },
        kind: "tripod",
        ...REFERENCE.tripod,
      }),
    state: { barrierArm: 360 },
    promises: [
      {
        name: "a whole turn brings the level arm back",
        read: { type: "angle", from: { site: "armBar", axis: "x" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "turnstile-flap-rest": {
    create: () =>
      AutoMovieArchetypeTurnstile.create({
        location: { file: "src/executable/cases/turnstileCases.ts", line: 57, column: 7 },
        kind: "flap",
        ...REFERENCE.flap,
      }),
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
    ],
  },
  "turnstile-flap-open": {
    create: () =>
      AutoMovieArchetypeTurnstile.create({
        location: { file: "src/executable/cases/turnstileCases.ts", line: 79, column: 7 },
        kind: "flap",
        ...REFERENCE.flap,
      }),
    state: { leftPaddleLeaf: 90, rightPaddleLeaf: 90 },
    promises: [
      {
        name: "the left leaf's hinge line faces forward when open",
        read: { type: "angle", from: { site: "leftPaddleLeaf", axis: "x" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the right leaf's hinge line faces forward when open",
        read: { type: "angle", from: { site: "rightPaddleLeaf", axis: "x" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "turnstile-flap-past-stop": {
    create: () =>
      AutoMovieArchetypeTurnstile.create({
        location: { file: "src/executable/cases/turnstileCases.ts", line: 102, column: 7 },
        kind: "flap",
        ...REFERENCE.flap,
      }),
    state: { leftPaddleLeaf: 91 },
    refused: true,
  },
  "turnstile-leaves-taller-than-cabinet": {
    create: () =>
      AutoMovieArchetypeTurnstile.create({
        location: { file: "src/executable/cases/turnstileCases.ts", line: 112, column: 7 },
        kind: "flap",
        ...REFERENCE.flap,
        leafHeight: 2,
      }),
    refused: true,
  },
};
