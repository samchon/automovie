import { TARGET_REFERENCE } from "../../internal/shooting-target/TARGET_REFERENCE";
import { INHALER_REFERENCE } from "../../internal/inhaler/INHALER_REFERENCE";
import { AutoMovieArchetypeInhaler } from "../../templates/props/AutoMovieArchetypeInhaler";
import { AutoMovieArchetypeDart } from "../../templates/sport/equipment/AutoMovieArchetypeDart";
import { AutoMovieArchetypeTarget } from "../../templates/sport/field/AutoMovieArchetypeTarget";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const target = (
  kind: AutoMovieArchetypeTarget.Kind,
  changes: Partial<AutoMovieArchetypeTarget.IPartParams> = {},
) => AutoMovieArchetypeTarget.part({ kind, ...changes });
const archery = (changes: Partial<AutoMovieArchetypeTarget.IPartParams> = {}) =>
  target("archery", { massKg: 45, ...changes });
const inhaler = (changes: Partial<AutoMovieArchetypeInhaler.IPartParams> = {}) =>
  AutoMovieArchetypeInhaler.part({ kg: 0.03, ...changes });
const dart = AutoMovieArchetypeDart.REFERENCE;

/** What a thrower, an archer and a patient need of a dart, a target and an inhaler. */
export const markAndDoseCases: Readonly<Record<string, IArchetypeCase>> = {
  "dart-rest": {
    create: () => AutoMovieArchetypeDart.part(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      facingPromise("tip", "y", 0),
      ...placedAt("tip", { x: 0, y: dart.length, z: 0 }),
      ...placedAt("grip", {
        y: dart.length - dart.pointLength - dart.barrelLength / 2,
      }),
      partReaches("vane-0", "x", "max", dart.flightWidth / 2),
    ],
  },
  "dart-custom-build": {
    create: () =>
      AutoMovieArchetypeDart.part({
        build: { needle: 0.35, stem: 0.75 },
      }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the stem spans its authored share of the barrel diameter",
        read: { type: "extent", parts: ["stem"], along: "x" },
        equals: 0.75 * dart.barrelDiameter,
        within: 1e-6,
      },
    ],
  },
  ...faultyCases(
    (changes: AutoMovieArchetypeDart.IPartParams) =>
      AutoMovieArchetypeDart.part(changes),
    {
      "dart-flight-over-its-barrel-faulty": [
        { flightWidth: 0.08 },
        "The flight ends behind the barrel, where the hand holds it.",
      ],
    },
  ),
  "target-dartboard": {
    create: () => target("dartboard"),
    promises: [
      MASS_PROMISE,
      facingPromise("face", "z", 0),
      ...placedAt("face", { x: 0, y: TARGET_REFERENCE.dartboard.middle!, z: 0.0381 }),
      // The black sector of the twenty, at the top.
      partReaches("ring5dark-0", "x", "center", 0),
      partReaches("ring5dark-0", "y", "max", TARGET_REFERENCE.dartboard.middle! + 0.162, 0.001),
      partReaches("body", "z", "min", 0),
      // The twenty at the top and the three at the bottom, between face and edge.
      partReaches("digit2-0", "y", "max", TARGET_REFERENCE.dartboard.middle! + 0.19775 + 0.0149, 0.001),
      // Clockwise from the top, the first 3 is that of the thirteen.
      partReaches("digit3-1", "y", "min", TARGET_REFERENCE.dartboard.middle! - 0.19775 - 0.0149, 0.001),
      // The six to the thrower's right.
      partReaches("digit6-0", "x", "max", 0.19775 + 0.0149, 0.001),
    ],
  },
  "target-archery": {
    create: () => archery(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      ...placedAt("face", { x: 0, y: TARGET_REFERENCE.archery.middle!, z: TARGET_REFERENCE.archery.depth! + TARGET_REFERENCE.archery.layer! }),
      {
        name: "the outermost ring is as wide as the face",
        read: { type: "extent", parts: ["ring5"], along: "x" },
        equals: { read: { type: "dimension", id: "face" } },
        within: 0.002,
      },
      {
        name: "the butt stands on its ledge",
        read: { type: "gap", from: ["body"], to: ["ledge"] },
        most: 1e-6,
      },
    ],
  },
  "target-dartboard-custom-form": {
    create: () => target("dartboard", { form: { numbers: null } }),
    promises: [
      MASS_PROMISE,
      facingPromise("face", "z", 0),
      ...placedAt("face", { x: 0, y: TARGET_REFERENCE.dartboard.middle!, z: 0.0381 }),
    ],
  },
  ...faultyCases(archery, {
    "target-face-wider-than-its-butt-faulty": [
      { width: 1.1 },
      "The scoring face lies on the target's width.",
    ],
    "target-below-the-floor-faulty": [
      { middle: 0.5 },
      "The target hangs above the floor.",
    ],
  }),
  "inhaler-rest": {
    create: () => inhaler(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      facingPromise("mouthpiece", "z", 0),
      ...placedAt("mouthpiece", { x: 0, z: 0.0275 }),
      ...placedAt("canister", { x: 0, y: INHALER_REFERENCE.height, z: 0 }),
    ],
  },
  "inhaler-pressed": {
    create: () => inhaler(),
    state: travelEndState("canister"),
    promises: [
      partReaches("canister", "y", "max", 0.072),
      {
        name: "the pressed canister comes down onto the foot",
        read: { type: "gap", from: ["canister"], to: ["foot"] },
        most: 1e-6,
      },
    ],
  },
  ...faultyCases(inhaler, {
    "inhaler-canister-lost-in-its-sleeve-faulty": [
      { travel: 0.03 },
      "The pressed canister still stands out of the sleeve.",
    ],
  }),
  "inhaler-custom-build": {
    create: () =>
      inhaler({
        build: {
          sleeve: 0.65,
          wall: 0.06,
          canister: 0.75,
          mouthpiece: { wide: 0.7, above: 0.12 },
        },
      }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the canister has its authored share of the sleeve width",
        read: { type: "extent", parts: ["canister"], along: "x" },
        equals: 0.75 * INHALER_REFERENCE.width,
        within: 1e-6,
      },
      {
        name: "the sleeve rises to its authored share of the height above the foot",
        read: { type: "extent", parts: ["sleeve"], along: "y" },
        equals: 0.65 * INHALER_REFERENCE.height - 0.06 * INHALER_REFERENCE.width,
        within: 1e-6,
      },
    ],
  },
};
