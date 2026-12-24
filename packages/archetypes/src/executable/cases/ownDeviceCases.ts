import { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { AutoMovieArchetypeTablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { refusalCases } from "./internal/refusalCases";
import { travelEndState } from "./internal/travelEndState";

const location = {
  file: "src/executable/cases/ownDeviceCases.ts",
  line: 17,
  column: 18,
} as const;

/** A screen as large as this share of the case. */
const screenSize = (width: number, depth: number): readonly IArchetypePromise[] => [
  {
    name: "the screen is as wide as the display",
    read: { type: "size", site: "screen", of: "width" },
    equals: width,
    within: 1e-9,
  },
  {
    name: "the screen is as high as the display",
    read: { type: "size", site: "screen", of: "depth" },
    equals: depth,
    within: 1e-9,
  },
];

/** A thicker phone with a lower wake key and a larger lens. */
const phone = (
  changes: Partial<Record<AutoMovieArchetypePhone.Dimension, number>> = {},
  build: Partial<AutoMovieArchetypePhone.IBuild> = {},
) =>
  AutoMovieArchetypePhone.create({
    location,
    sizes: "specimen",
    width: 0.068,
    height: 0.15,
    thickness: 0.0095,
    mass: 0.185,
    ...changes,
    build: {
      glass: 0.12,
      corner: 0.1,
      display: { width: 0.9, height: 0.9 },
      lens: { y: 0.88, diameter: 0.2 },
      sideButton: { at: 0.6, length: 0.09, breadth: 0.4, depth: 0.2, travel: 0.1 },
      ...build,
    },
  });

/** A deeper camera with its own viewfinder. */
const camera = (
  changes: Partial<Record<AutoMovieArchetypeCamera.Dimension, number>> = {},
) =>
  AutoMovieArchetypeCamera.create({
    location,
    sizes: "specimen",
    width: 0.115,
    height: 0.07,
    thickness: 0.03,
    depth: 0.045,
    mass: 0.35,
    ...changes,
    build: {
      shoulder: 0.9,
      lens: { diameter: 0.6, glass: 0.8, set: 0.4 },
      shutter: { diameter: 0.5, depth: 0.15, travel: 0.05 },
      display: { width: 0.6, height: 0.75 },
      viewfinder: { x: 0.25, y: 0.93, width: 0.1, height: 0.06 },
    },
  });

/** A small tablet with its power key on the other side of the top. */
const tablet = (
  changes: Partial<Record<AutoMovieArchetypeTablet.Dimension, number>> = {},
) =>
  AutoMovieArchetypeTablet.create({
    location,
    sizes: "specimen",
    width: 0.16,
    height: 0.24,
    thickness: 0.008,
    mass: 0.4,
    ...changes,
    build: {
      glass: 0.2,
      corner: 0.05,
      display: { width: 0.85, height: 0.9 },
      lens: { x: 0.4, y: 0.93, diameter: 0.06 },
      topButton: { at: -0.3, length: 0.1, breadth: 0.4, depth: 0.25, travel: 0.1 },
    },
  });

/** A thick remote with twelve small keys. */
const remote = (
  changes: Partial<Record<AutoMovieArchetypeRemote.Dimension, number>> = {},
  keys: Partial<AutoMovieArchetypeRemote.IBuild["keys"]> = {},
) =>
  AutoMovieArchetypeRemote.create({
    location,
    sizes: "specimen",
    width: 0.045,
    height: 0.17,
    thickness: 0.018,
    mass: 0.09,
    ...changes,
    build: {
      face: 0.4,
      travel: 0.05,
      button: { y: 0.8, diameter: 0.5 },
      keys: {
        columns: 3, rows: 4, y: 0.6, across: 0.3, down: 0.08, diameter: 0.24, ...keys,
      },
    },
  });

/** A small radio with a lower talk key and a short antenna. */
const radio = (
  changes: Partial<Record<AutoMovieArchetypeRadio.Dimension, number>> = {},
  build: Partial<AutoMovieArchetypeRadio.IBuild> = {},
) =>
  AutoMovieArchetypeRadio.create({
    location,
    sizes: "specimen",
    width: 0.055,
    height: 0.11,
    thickness: 0.035,
    mass: 0.25,
    ...changes,
    build: {
      talk: { at: 0.6, length: 0.25, breadth: 0.4, depth: 0.12, travel: 0.05 },
      antenna: { x: -0.3, diameter: 0.16, length: 0.8 },
      volume: { x: 0.3, diameter: 0.2, height: 0.1, travel: 180 },
      channel: { x: 0.02, diameter: 0.22, height: 0.07, travel: 330 },
      ...build,
    },
  });

/** The handheld devices at an author's own sizes and build, and in use. */
export const ownDeviceCases: Readonly<Record<string, IArchetypeCase>> = {
  "device-phone-of-an-own-size": {
    create: () => phone(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...screenSize(0.9 * 0.068, 0.9 * 0.15),
      partReaches("glass", "z", "max", 0.00475),
      partReaches("lensGlass", "z", "min", -0.00475),
      partReaches("lensGlass", "y", "center", 0.132),
      partReaches("sideKey", "x", "max", 0.034),
      ...placedAt("sideButton", { x: 0.034, y: 0.09, z: 0 }),
      facingPromise("sideButton", "x", 0),
      ...placedAt("lens", { x: 0, y: 0.132, z: -0.00475 }),
      facingPromise("lens", "z", 180),
    ],
  },
  "device-phone-of-an-own-size-pressed": {
    create: () => phone(),
    state: travelEndState("sideButton"),
    promises: [
      partReaches("sideKey", "x", "max", 0.034 - 0.1 * 0.0095),
      partReaches("body", "x", "max", 0.034),
    ],
  },
  "device-phone-with-its-lens-over-the-edge": {
    create: () => phone({}, { lens: { y: 0.97, diameter: 0.2 } }),
    refused: "touch or cross",
  },
  "device-camera-of-an-own-size": {
    create: () => camera(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...screenSize(0.6 * 0.115, 0.75 * 0.07),
      partReaches("body", "x", "max", 0.0575),
      partReaches("grip", "x", "min", -0.0575),
      partReaches("lens", "z", "max", 0.03),
      partReaches("lensGlass", "z", "max", 0.024),
      ...placedAt("lens", { x: 0.015, y: 0.035, z: 0.03 }),
      ...placedAt("button", { x: -0.0425, y: 0.07, z: 0 }),
      facingPromise("button", "y", 0),
      ...placedAt("viewfinder", { x: 0.04375, y: 0.0651, z: -0.015 }),
      facingPromise("viewfinder", "z", 180),
    ],
  },
  "device-camera-shutter-pressed": {
    create: () => camera(),
    state: travelEndState("button"),
    promises: [
      partReaches("shutterKey", "y", "max", 0.07 - 0.05 * 0.03),
      partReaches("grip", "y", "max", 0.07),
    ],
  },
  "device-camera-x100vi-viewfinder": {
    create: () => AutoMovieArchetypeCamera.create({ location, model: "x100vi" }),
    promises: [
      {
        name: "the window lies over the screen",
        read: { type: "distance", from: { site: "screen" }, to: { site: "viewfinder" }, along: "y" },
        least: 0.03,
      },
    ],
  },
  ...refusalCases(camera, {
    "device-camera-without-a-barrel": [
      { depth: 0.03 },
      "Value outside The lens stands before the body.",
    ],
  }),
  "device-tablet-of-an-own-size": {
    create: () => tablet(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...screenSize(0.85 * 0.16, 0.9 * 0.24),
      partReaches("glass", "z", "max", 0.004),
      partReaches("topKey", "y", "max", 0.24),
      partReaches("lensGlass", "x", "center", 0.064),
      ...placedAt("topButton", { x: -0.048, y: 0.24, z: -0.0008 }),
      facingPromise("topButton", "y", 0),
      ...placedAt("lens", { x: 0.064, y: 0.2232, z: -0.004 }),
      facingPromise("lens", "z", 180),
    ],
  },
  "device-tablet-power-key-pressed": {
    create: () => tablet(),
    state: travelEndState("topButton"),
    promises: [
      partReaches("topKey", "y", "max", 0.24 - 0.1 * 0.008),
      partReaches("glass", "y", "max", 0.24),
    ],
  },
  "device-remote-of-an-own-size": {
    create: () => remote(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("facePlate", "z", "max", 0.009),
      ...placedAt("button", { x: 0, y: 0.136, z: 0.009 }),
      ...placedAt("key0", { x: -0.0135, y: 0.102, z: 0.009 }),
      ...placedAt("key11", { x: 0.0135, y: 0.0612, z: 0.009 }),
      facingPromise("key11", "z", 0),
    ],
  },
  "device-remote-key-pressed": {
    create: () => remote(),
    state: travelEndState("key11"),
    promises: [
      partReaches("key11Cap", "z", "max", 0.009 - 0.05 * 0.018),
      partReaches("key10Cap", "z", "max", 0.009),
    ],
  },
  "device-remote-button-pressed": {
    create: () => AutoMovieArchetypeRemote.create({ location, model: "siri" }),
    state: travelEndState("button"),
    promises: [
      partReaches("buttonCap", "z", "max", (0.5 - AutoMovieArchetypeRemote.BUILD.travel) * 0.00925),
      partReaches("key0Cap", "z", "max", 0.00925 / 2),
    ],
  },
  "device-remote-with-touching-keys": {
    create: () => remote({}, { across: 0.2 }),
    refused: "touch or cross",
  },
  "device-radio-of-an-own-size": {
    create: () => radio(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("facePlate", "y", "max", 0.11),
      partReaches("antenna", "y", "max", 0.198),
      partReaches("talkKey", "x", "min", -0.0275),
      ...placedAt("talk", { x: -0.0275, y: 0.066, z: -0.0021 }),
      facingPromise("talk", "x", 180),
      ...placedAt("volume", { x: 0.0165, y: 0.121, z: 0 }),
      ...placedAt("channel", { x: 0.0011, y: 0.1177, z: 0 }),
      facingPromise("channel", "y", 0),
      ...placedAt("speaker", { x: 0, y: 0.055, z: 0.0175 }),
      partReaches("volumePointer", "z", "center", -0.00275),
    ],
  },
  "device-radio-talking-and-turned-up": {
    create: () => radio(),
    state: travelEndState({ talk: "travel", volume: "travel" }),
    promises: [
      partReaches("talkKey", "x", "min", -0.0275 + 0.05 * 0.035),
      partReaches("volumePointer", "z", "center", 0.00275),
    ],
  },
  "device-radio-knobs-touching": {
    create: () =>
      radio({}, { channel: { x: 0.2, diameter: 0.22, height: 0.07, travel: 330 } }),
    refused: "channelKnob enters",
  },
  "device-radio-knob-over-the-edge": {
    create: () =>
      radio({}, { volume: { x: 0.4, diameter: 0.2, height: 0.1, travel: 180 } }),
    refused: "volumeKnob reaches",
  },
  "device-dispatch-own-remote": {
    create: () =>
      AutoMovieArchetypeDevice.create({
        location,
        kind: "remote",
        sizes: "specimen",
        width: 0.05,
        height: 0.15,
        thickness: 0.02,
        mass: 0.1,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...placedAt("button", { x: 0, y: 0.75 * 0.15, z: 0.01 }),
    ],
  },
  ...refusalCases(phone, {
    "device-phone-without-mass": [{ mass: 0 }, "Value outside The specimen has a mass."],
  }),
  ...refusalCases(remote, {
    "device-remote-without-thickness": [
      { thickness: 0 },
      "Value outside The specimen has a thickness.",
    ],
  }),
  ...refusalCases(tablet, {
    "device-tablet-without-width": [{ width: 0 }, "Value outside The specimen has a width."],
  }),
  ...refusalCases(radio, {
    "device-radio-without-height": [{ height: 0 }, "Value outside The specimen has a height."],
  }),
};
