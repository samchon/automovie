import { AutoMovieArchetypeCrab } from "../../templates/animals/AutoMovieArchetypeCrab";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeCrab.REFERENCE;
const crab = (
  changes: AutoMovieArchetypeCrab.IPartParams = {},
) =>
  AutoMovieArchetypeCrab.part({
    width: REFERENCE.width,
    massKg: REFERENCE.mass,
    build: AutoMovieArchetypeCrab.BUILD,
    ...changes,
  });

/** A long body with a hinged tail on four pairs of legs of three bones. */
const LOBSTER: AutoMovieArchetypeCrab.IBuild = {
  bodies: [
    {
      id: "shell",
      color: "#2d3a52",
      shape: { type: "ellipsoid", radii: [0.5, 0.45, 1.2], at: [0, 0.7, 0] },
    },
    {
      id: "tail",
      color: "#2d3a52",
      shape: {
        type: "rod",
        radius: 0.35,
        from: [0, 0.7, -1.1],
        to: [0, 0.7, -2.3],
      },
      joint: {
        type: "hinge",
        id: "tailJoint1",
        at: [0, 0.7, -1],
        axis: [-1, 0, 0],
        along: [0, 0, -1],
        travel: 100,
        reverse: 0,
      },
    },
    {
      id: "fan",
      rides: "tailJoint1",
      color: "#2d3a52",
      shape: { type: "ellipsoid", radii: [0.5, 0.06, 0.3], at: [0, 0.7, -2.8] },
    },
  ],
  limbs: [0.5, 0.2, -0.1, -0.4].map((z, index) => ({
    id: `Leg${index + 1}`,
    paired: true,
    color: "#2d3a52",
    radius: 0.05,
    points: [
      [0.35, 0.6, z],
      [0.8, 0.9, z],
      [1.3, 0.5, z],
      [1.5, 0, z],
    ],
    joints: [{}, {}, {}],
    foot: true,
  })),
};

/** What a walk needs of the crab. */
export const crabCases: Readonly<Record<string, IArchetypeCase>> = {
  "crab-rest": {
    create: () => crab(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      spanPromise("x", "width", ["shell"]),
      {
        name: "the left front foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftLeg1Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the right front foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rightLeg1Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the left hind foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftLeg4Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the right hind foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rightLeg4Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the shell is held clear of the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["shell"], align: { y: "min" } },
          along: "y",
        },
        least: { read: { type: "dimension", id: "width" }, times: 0.1 },
      },
      {
        name: "the left feet are on +X",
        read: {
          type: "distance",
          from: { parts: ["rightLeg2Bone2"] },
          to: { parts: ["leftLeg2Bone2"] },
          along: "x",
        },
        least: { read: { type: "dimension", id: "width" } },
      },
    ],
  },
  "crab-of-a-lobster's-build": {
    create: () => crab({ width: 0.1, build: LOBSTER }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the last left foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftLeg4Bone3"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the last right foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rightLeg4Bone3"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the tail ends 3.1 shell widths behind the middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["fan"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "width" }, times: -3.1 },
      },
    ],
  },
  "crab-lobster-tail-curled": {
    create: () => crab({ width: 0.1, build: LOBSTER }),
    state: { tailJoint1: 90 },
    promises: [
      {
        name: "the fan hangs under the tail's hinge",
        read: {
          type: "distance",
          from: { site: "tailJoint1" },
          to: { parts: ["fan"] },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "width" }, times: -1.8 },
      },
    ],
  },
  "crab-claw-raised": {
    create: () => crab(),
    state: { leftClawJoint2: [30, 0, 0] },
    promises: [
      {
        name: "the claw leaves the level of the resting one",
        read: {
          type: "distance",
          from: { parts: ["rightClaw"] },
          to: { parts: ["leftClaw"] },
          along: "y",
        },
        least: 0.005,
      },
    ],
  },
  "crab-claw-open": {
    create: () => crab(),
    state: { leftClawJoint3: 40, rightClawJoint3: 40 },
    promises: [
      {
        name: "the left claw's outer finger swings toward +X",
        read: {
          type: "distance",
          from: { parts: ["leftClawFinger"], align: { x: "max" } },
          to: { parts: ["leftClawThumb"], align: { x: "max" } },
          along: "x",
        },
        least: { read: { type: "dimension", id: "width" }, times: 0.1 },
      },
      {
        name: "the right one mirrors it",
        read: {
          type: "distance",
          from: { parts: ["rightClawThumb"], align: { x: "min" } },
          to: { parts: ["rightClawFinger"], align: { x: "min" } },
          along: "x",
        },
        least: { read: { type: "dimension", id: "width" }, times: 0.1 },
      },
    ],
  },
  "crab-hip-at-its-end": {
    create: () => crab(),
    state: { leftLeg2Joint1: [69, 0, 0] },
    promises: [MASS_PROMISE],
  },
  "crab-hip-past-its-end": {
    create: () => crab(),
    state: { leftLeg2Joint1: [70, 0, 0] },
    faults: true,
  },
  "crab-knee-sideways": {
    create: () => crab(),
    state: { leftLeg2Joint2: [0, 1, 0] },
    faults: true,
  },
  "crab-without-mass": {
    create: () => crab({ massKg: 0 }),
    faults: "The crab weighs something.",
  },
};
