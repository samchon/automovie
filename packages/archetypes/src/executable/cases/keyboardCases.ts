import { KEYBOARD_INPUTS } from "./internal/KEYBOARD_INPUTS";
import { AutoMovieArchetypeDesktopKeyboard } from "../../templates/props/AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeLaptop } from "../../templates/props/AutoMovieArchetypeLaptop";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { asPartCase } from "./internal/asPartCase";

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
  changes: Partial<Record<"width" | "depth" | "height" | "kg" | "margin", number>> = {},
  build: Partial<AutoMovieArchetypeDesktopKeyboard.IBuild> = {},
) =>
  AutoMovieArchetypeDesktopKeyboard.part({
    width: 0.36,
    depth: 0.13,
    height: 0.02,
    kg: 0.7,
    margin: 0.012,
    ...changes,
    build: { floor: 0.25, proud: 0.3, press: 0.15, gap: 0.1, ...build },
  });

/** A full-size keyboard with some of its blocks. */
const fullKeyboard = (
  blocks: readonly AutoMovieArchetypeDesktopKeyboard.IKeyBlock[],
) =>
  AutoMovieArchetypeDesktopKeyboard.part({
    width: 0.45, depth: 0.14, height: 0.03, kg: 0.9, margin: 0.008, blocks,
  });

/** How far one key lies from another, in pitches. */
const apart = (
  from: string, to: string, along: "x" | "z", pitches: number,
): IArchetypePromise => ({
  name: `${to} lies ${pitches} pitches from ${from} along ${along}`,
  read: { type: "distance", from: { site: from }, to: { site: to }, along },
  equals: pitches * PITCH,
  within: 1e-12,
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
  "keyboard-desktop-full-size": {
    create: () => fullKeyboard(Object.values(AutoMovieArchetypeDesktopKeyboard.BLOCKS).flat()),
    promises: [
      ...promises,
      RESTING_PROMISE,
      MASS_PROMISE,
      apart("1", "escape", "x", -1),
      apart("1", "escape", "z", -1.25),
      apart("escape", "f1", "x", 2),
      apart("f4", "f5", "x", 1.5),
      apart("a", "arrowUp", "x", 14.5),
      apart("arrowUp", "arrowDown", "z", 1),
      apart("arrowLeft", "arrowRight", "x", 2),
      apart("arrowRight", "numpadDecimal", "x", 3.25),
      apart("numpad5", "a", "z", 0),
      apart("numpad7", "numpadAdd", "z", 0.5),
      ...(["width", "depth"] as const).map((of): IArchetypePromise => ({
        name: `the keypad's Enter has its whole ${of}`,
        read: { type: "size", site: "numpadEnter", of },
        equals: (of === "width" ? 1 : 2) * PITCH,
        within: 1e-12,
      })),
    ],
  },
  "keyboard-desktop-with-its-keypad-moved": {
    create: () => {
      const { main, keypad } = AutoMovieArchetypeDesktopKeyboard.BLOCKS;
      return fullKeyboard([...main, ...keypad.map((block) => ({ ...block, left: 15.25 }))]);
    },
    promises: [...promises, apart("a", "numpad4", "x", 13.5)],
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
    faults: true,
  },
  ...faultyCases(ownKeyboard, {
    "keyboard-desktop-too-narrow": [
      { width: 0.3 },
      "All key blocks fit between the side margins.",
    ],
    "keyboard-desktop-too-shallow": [
      { depth: 0.1 },
      "All key rows fit behind the typing edge.",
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
  "keyboard-desktop-keys": {
    create: () => asPartCase("case", AutoMovieArchetypeDesktopKeyboard.part({ ...KEYBOARD_INPUTS.keyboard }), { seed: 3 }),
    promises,
  },
  "keyboard-laptop-keys": {
    create: () => asPartCase("case", AutoMovieArchetypeLaptop.part({ ...KEYBOARD_INPUTS.laptop }), { seed: 3 }),
    promises,
  },
};
