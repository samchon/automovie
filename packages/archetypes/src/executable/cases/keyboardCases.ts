import { KEYBOARD_INPUTS } from "./internal/KEYBOARD_INPUTS";
import { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { refusalCases } from "./internal/refusalCases";
import { travelEndState } from "./internal/travelEndState";

/** Key pitch, metres (0.750 in). */
const PITCH: number = 0.01905;

/** Every character of the US layout, each named by itself. */
const CHARACTERS: string = "abcdefghijklmnopqrstuvwxyz0123456789`-=[]\\;',./ ";

/** Both keyboard kinds state the same layout, so they keep the same facts. */
const promises: readonly IArchetypePromise[] = [
  ...[...CHARACTERS].map(
    (key): IArchetypePromise => ({
      name: `the key ${JSON.stringify(key)} is a key-pitch square`,
      read: { type: "size", site: key, of: "width" },
      equals: PITCH,
      within: 1e-12,
    }),
  ),
  {
    name: "neighbouring keys of a row lie one pitch apart",
    read: {
      type: "distance",
      from: { site: "f" },
      to: { site: "g" },
      along: "x",
    },
    equals: PITCH,
    within: 1e-12,
  },
  {
    name: "the key row above the home row lies one pitch toward the back",
    read: {
      type: "distance",
      from: { site: "a" },
      to: { site: "q" },
      along: "z",
    },
    equals: -PITCH,
    within: 1e-12,
  },
  {
    name: "the Tab row starts a quarter pitch left of the home row",
    read: {
      type: "distance",
      from: { site: "a" },
      to: { site: "q" },
      along: "x",
    },
    equals: -0.25 * PITCH,
    within: 1e-12,
  },
  {
    name: "the left Shift row starts half a pitch right of the home row",
    read: {
      type: "distance",
      from: { site: "a" },
      to: { site: "z" },
      along: "x",
    },
    equals: 0.5 * PITCH,
    within: 1e-12,
  },
  {
    name: "the digit row lies two pitches toward the back",
    read: {
      type: "distance",
      from: { site: "a" },
      to: { site: "1" },
      along: "z",
    },
    equals: -2 * PITCH,
    within: 1e-12,
  },
  {
    name: "the digit 1 lies three quarters of a pitch left of the home row's a",
    read: {
      type: "distance",
      from: { site: "a" },
      to: { site: "1" },
      along: "x",
    },
    equals: -0.75 * PITCH,
    within: 1e-12,
  },
  {
    name: "the backslash key is 1.5 keys wide, so its centre is 1.25 pitches off the bracket",
    read: {
      type: "distance",
      from: { site: "]" },
      to: { site: "\\" },
      along: "x",
    },
    equals: 1.25 * PITCH,
    within: 1e-12,
  },
  {
    name: "the space bar lies two pitches toward the typist",
    read: {
      type: "distance",
      from: { site: "a" },
      to: { site: " " },
      along: "z",
    },
    equals: 2 * PITCH,
    within: 1e-12,
  },
];

/** A thicker and deeper keyboard of an author's own, with caps that stand higher. */
const ownKeyboard = (
  changes: Partial<Record<"width" | "depth" | "height" | "mass" | "margin", number>> = {},
  build: Partial<AutoMovieArchetypeDesktopKeyboard.IBuild> = {},
) =>
  AutoMovieArchetypeDesktopKeyboard.create({
    location: { file: "src/executable/cases/keyboardCases.ts", line: 125, column: 3 },
    sizes: "specimen",
    width: 0.36,
    depth: 0.13,
    height: 0.02,
    mass: 0.7,
    margin: 0.012,
    ...changes,
    build: { floor: 0.25, proud: 0.3, press: 0.15, gap: 0.1, ...build },
  });

/** The keyboards' cases. */
export const keyboardCases: Readonly<Record<string, IArchetypeCase>> = {
  "keyboard-desktop-of-an-own-size": {
    create: () => ownKeyboard(),
    promises: [
      ...promises,
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("base", "y", "max", 0.014),
      partReaches("aCap", "y", "max", 0.02),
      ...placedAt("enter", { x: 6.375 * PITCH, y: 0.02, z: 0.005375 }),
      {
        name: "neighbouring caps leave the author's gap",
        read: { type: "gap", from: ["fCap"], to: ["gCap"] },
        equals: 0.1 * PITCH,
        within: 1e-6,
      },
    ],
  },
  "keyboard-desktop-key-pressed": {
    create: () => ownKeyboard(),
    state: travelEndState("aPress"),
    promises: [
      partReaches("aCap", "y", "max", 0.017),
      partReaches("sCap", "y", "max", 0.02),
      ...placedAt("a", { y: 0.017 }),
    ],
  },
  "keyboard-desktop-without-room-for-its-stroke": {
    create: () => ownKeyboard({}, { floor: 0.8 }),
    refused: true,
  },
  ...refusalCases(ownKeyboard, {
    "keyboard-desktop-too-narrow": [
      { width: 0.3 },
      "The ANSI block spans fifteen key pitches.",
    ],
    "keyboard-desktop-too-shallow": [
      { depth: 0.1 },
      "All five key rows fit behind the typing edge.",
    ],
    "keyboard-desktop-without-a-height": [
      { height: 0 },
      "Value outside The specimen has a height.",
    ],
    "keyboard-desktop-without-a-margin": [
      { margin: 0 },
      "Value outside Inset from the typing edge and sides.",
    ],
  }),
  "keyboard-dispatch-desktop": {
    create: () => AutoMovieArchetypeKeyboard.create({ location: { file: "src/executable/cases/keyboardCases.ts", line: 117, column: 19 }, ...KEYBOARD_INPUTS.keyboard, kind: "keyboard" }, 3),
    promises,
  },
  "keyboard-desktop-keys": {
    create: () => AutoMovieArchetypeDesktopKeyboard.create({ location: { file: "src/executable/cases/keyboardCases.ts", line: 121, column: 19 }, ...KEYBOARD_INPUTS.keyboard }, 3),
    promises,
  },
  "keyboard-laptop-keys": {
    create: () => AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/cases/keyboardCases.ts", line: 125, column: 19 }, ...KEYBOARD_INPUTS.laptop }, 3),
    promises,
  },
};
