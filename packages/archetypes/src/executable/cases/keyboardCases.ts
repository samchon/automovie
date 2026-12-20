import { KEYBOARD_INPUTS } from "./internal/KEYBOARD_INPUTS";
import { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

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

/** The keyboards' cases. */
export const keyboardCases: Readonly<Record<string, IArchetypeCase>> = {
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
