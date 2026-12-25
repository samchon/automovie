import { SAFE_REFERENCE } from "../../internal/storage-mechanisms/SAFE_REFERENCE";
import { SHOWCASE_REFERENCE } from "../../internal/storage-mechanisms/SHOWCASE_REFERENCE";
import { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";
import { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";
import { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

type Change<T> = Partial<Omit<T, "location" | "kind" | "hinge">>;

const safe = (change: Change<AutoMovieArchetypeSafe.IParams> = {}) =>
  AutoMovieArchetypeSafe.create({ hinge: "right", ...change });

const showcase = (change: Change<AutoMovieArchetypeShowcase.IParams> = {}) =>
  AutoMovieArchetypeShowcase.create({ model: "PW/SC482", ...change });

const wardrobe = (
  change: Change<AutoMovieArchetypeStorage.IKindParams<"wardrobe">> = {},
) =>
  AutoMovieArchetypeStorage.create({
    kind: "wardrobe",
    model: "CLIP top 110",
    ...FURNITURE_INPUTS.storage.wardrobe,
    ...change,
  });

const chest = (
  change: Change<AutoMovieArchetypeStorage.IKindParams<"chest">> = {},
) =>
  AutoMovieArchetypeStorage.create({
    kind: "chest",
    model: "3832-E16",
    ...FURNITURE_INPUTS.storage.chest,
    ...change,
  });

const locker = (
  change: Change<AutoMovieArchetypeStorage.IKindParams<"locker">> = {},
) =>
  AutoMovieArchetypeStorage.create({
    kind: "locker",
    model: "12x18",
    ...FURNITURE_INPUTS.storage.locker,
    ...change,
  });

const bookcase = (
  change: Change<AutoMovieArchetypeStorage.IKindParams<"bookcase">> = {},
) =>
  AutoMovieArchetypeStorage.create({
    kind: "bookcase",
    ...FURNITURE_INPUTS.storage.bookcase,
    ...change,
  });

/** The bay over the first shelf is as high as the one over the second. */
const EQUAL_BAYS: IArchetypePromise = {
  name: "the bay over the first shelf is as high as the next",
  read: { type: "gap", from: ["shelf-1"], to: ["shelf-2"] },
  equals: { read: { type: "gap", from: ["shelf-2"], to: ["shelf-3"] } },
  within: 1e-6,
};

/** A door square to the case spans its own thickness from side to side. */
const squareTo = (door: string, thickness: string): IArchetypePromise =>
  spanPromise("x", thickness, [door]);

/** The facts that make each piece of storage open, hold things and resize. */
export const storageCases: Readonly<Record<string, IArchetypeCase>> = {
  "storage-safe-open": {
    create: () => safe({ shelves: 3 }),
    state: { door: 90, handle: 90 },
    promises: [
      RESTING_PROMISE,
      squareTo("door", "door"),
      // A lever 0.16 m long points down from its axis at 0.9 m.
      partReaches("lever", "y", "min", SAFE_REFERENCE.handleHeight - SAFE_REFERENCE.handleLength, 1e-6),
      // The walls are 50 mm thick, so the safe is hollow from there up.
      ...placedAt("inside", { x: 0, y: SAFE_REFERENCE.wall }),
      EQUAL_BAYS,
      MASS_PROMISE,
    ],
  },
  "storage-safe-handle-shut": {
    create: () => safe(),
    promises: [
      partReaches("lever", "y", "center", SAFE_REFERENCE.handleHeight, 1e-6),
      partReaches("dial", "y", "center", SAFE_REFERENCE.dialHeight, 1e-6),
    ],
  },
  "storage-safe-own-sizes": {
    create: () =>
      AutoMovieArchetypeSafe.create({
        hinge: "left",
        height: 0.6,
        width: 0.45,
        depth: 0.4,
        clearHeight: 0.5,
        clearWidth: 0.36,
        door: 0.06,
        wall: 0.04,
        handleHeight: 0.25,
        handleInset: 0.08,
        handleLength: 0.1,
        dialHeight: 0.4,
        swing: 175,
        mass: 60,
      }),
    state: travelEndState({ door: "travel", handle: "travel", dial: "reverse" }),
    promises: [
      RESTING_PROMISE,
      spanPromise("y", "height"),
      spanPromise("x", "width", ["side-left", "side-right"]),
      travelPromise("door"),
      partReaches("lever", "y", "min", 0.15, 1e-6),
      MASS_PROMISE,
    ],
  },
  ...faultyCases(safe, {
    "storage-safe-thick-wall": [
      { wall: 0.12 },
      "The frame stands before the walls on both sides of the door.",
    ],
    "storage-safe-solid": [{ depth: 0.15 }, "The safe is hollow behind its door."],
    "storage-safe-long-handle": [
      { handleLength: 0.5 },
      "The handle ends before the hinge.",
    ],
    "storage-safe-wide-swing": [
      { swing: 200 },
      "The door opens until it lies along the front.",
    ],
  }),

  "storage-showcase-shut": {
    create: () => showcase({ shelves: 3 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "length"),
      spanPromise("y", "height"),
      spanPromise("z", "depth"),
      // The base is 100 mm high.
      ...placedAt("inside", { x: 0, y: SHOWCASE_REFERENCE.base, z: 0 }),
      EQUAL_BAYS,
      MASS_PROMISE,
    ],
  },
  "storage-showcase-left-open": {
    create: () => showcase(),
    state: travelEndState("leftDoor"),
    promises: [
      travelPromise("leftDoor"),
      // It stops where it laps the middle by half of the 50 mm overlap.
      partReaches("door-left", "x", "max", SHOWCASE_REFERENCE.overlap / 2),
    ],
  },
  "storage-showcase-right-open": {
    create: () => showcase(),
    state: travelEndState("rightDoor"),
    promises: [
      travelPromise("rightDoor"),
      partReaches("door-right", "x", "min", -SHOWCASE_REFERENCE.overlap / 2),
    ],
  },
  "storage-showcase-own-sizes": {
    create: () =>
      showcase({
        model: "specimen",
        length: 1.5,
        height: 1.1,
        depth: 0.6,
        base: 0.4,
        shelfDepth: 0.4,
        shelves: 1,
        mass: 82,
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "length"),
      spanPromise("y", "height"),
      spanPromise("z", "depth"),
      spanPromise("z", "shelfDepth", ["shelf-1"]),
      MASS_PROMISE,
    ],
  },
  ...faultyCases(showcase, {
    "storage-showcase-deep-shelf": [
      { shelfDepth: 0.5 },
      "The shelves end before the panes.",
    ],
    "storage-showcase-wide-track": [
      { trackGap: 0.02 },
      "The two panes slide side by side within the posts.",
    ],
    "storage-showcase-catalogue-length": [
      { length: 1 },
      "Value differs from the one of PW/SC482",
    ],
  }),

  "storage-wardrobe-open": {
    create: () => wardrobe(),
    state: { leftDoor: 90, rightDoor: 90 },
    promises: [
      squareTo("door-left", "leaf"),
      squareTo("door-right", "leaf"),
      // Half of the 1.2 m width stands out from the front at 0.3 m.
      partReaches("door-left", "z", "max", 0.9, 1e-6),
    ],
  },
  "storage-wardrobe-own-swing": {
    create: () =>
      wardrobe({
        model: "specimen",
        swing: 170,
        width: 0.9,
        height: 1.7,
        depth: 0.5,
        panel: 0.018,
        leaf: 0.022,
        pullLength: 0.3,
        mass: 48,
      }),
    state: travelEndState({ leftDoor: "travel", rightDoor: "travel" }),
    promises: [
      spanPromise("y", "height"),
      spanPromise("y", "pullLength", ["pull-left"]),
      travelPromise("leftDoor"),
      travelPromise("rightDoor"),
      MASS_PROMISE,
    ],
  },
  "storage-wardrobe-pull-over-door": {
    create: () => wardrobe({ pullHeight: 2.3 }),
    faults: true,
  },
  ...faultyCases(wardrobe, {
    "storage-wardrobe-plinth": [{ plinth: 0.1 }, OTHER_KIND_REASON],
    "storage-wardrobe-catalogue-swing": [
      { swing: 100 },
      "Value differs from the one of CLIP top 110",
    ],
  }),

  "storage-locker-open": {
    create: () => locker(),
    state: { door: 90 },
    promises: [squareTo("door", "leaf"), MASS_PROMISE],
  },
  "storage-locker-own-sizes": {
    create: () =>
      locker({
        model: "specimen",
        width: 0.4,
        depth: 0.5,
        height: 1.5,
        legs: 0.1,
        shelfHeight: 1.2,
        panel: 0.012,
        swing: 175,
        mass: 28,
      }),
    state: travelEndState("door"),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width", ["side-left", "side-right"]),
      // The shelf's top is 1.2 m over a bottom 0.1 m high.
      ...placedAt("shelf1", { y: 1.3 }),
      travelPromise("door"),
    ],
  },
  ...faultyCases(locker, {
    "storage-locker-high-shelf": [
      { shelfHeight: 1.9 },
      "The hat shelf stands under the roof.",
    ],
    "storage-locker-travel": [{ travel: 0.3 }, OTHER_KIND_REASON],
  }),

  "storage-chest-own-sizes-drawn": {
    create: () =>
      chest({
        model: "specimen",
        drawers: 5,
        width: 0.9,
        depth: 0.5,
        height: 1.2,
        travel: 0.42,
        mass: 45,
      }),
    state: { drawer1: 0.42, drawer5: 0.42 },
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      // Five bays of 0.24 m.
      ...placedAt("drawer1", { y: 0.12 }),
      ...placedAt("drawer4", { y: 0.84 }),
      // The front's face stands 0.25 m out, and the drawn one 0.42 m further.
      partReaches("front-4", "z", "max", 0.25),
      partReaches("front-5", "z", "max", 0.67),
      MASS_PROMISE,
    ],
  },
  "storage-filing-cabinet-pulls": {
    create: () =>
      AutoMovieArchetypeStorage.create({
        kind: "filingCabinet",
        ...FURNITURE_INPUTS.storage.filingCabinet,
      }),
    // A bay is 0.3302 m, and the bar's axis is 36 mm before a front at 0.3175 m.
    promises: [
      ...placedAt("pull1", { x: 0, y: 0.1651, z: 0.3535 }),
      ...placedAt("pull4", { x: 0, y: 1.1557, z: 0.3535 }),
    ],
  },
  ...faultyCases(chest, {
    "storage-chest-thick-slide": [
      { slideMember: 0.005 },
      "Three slide members lie side by side beside a drawer.",
    ],
    "storage-chest-far-drawer": [
      { model: "specimen", travel: 1 },
      "The middle member keeps hold of the drawer and the case.",
    ],
    "storage-chest-low-drawers": [
      { drawers: 14 },
      "Each drawer has walls above its bottom.",
    ],
    "storage-chest-shelf-height": [{ shelfHeight: 0.5 }, OTHER_KIND_REASON],
  }),

  "storage-bookcase-own-sizes": {
    create: () =>
      bookcase({
        width: 0.6,
        height: 1.06,
        depth: 0.35,
        panel: 0.025,
        plinth: 0.08,
        shelves: 3,
        mass: 20,
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      spanPromise("z", "depth"),
      EQUAL_BAYS,
      MASS_PROMISE,
    ],
  },
  ...faultyCases(bookcase, {
    "storage-bookcase-too-many-shelves": [
      { shelves: 120 },
      "Every shelf has room above it.",
    ],
    "storage-bookcase-swing": [{ swing: 90 }, OTHER_KIND_REASON],
  }),

  // A cupboard with one door on a base board, which has no name here.
  "storage-own-parts-door-and-plinth": {
    create: () =>
      AutoMovieArchetypeStorage.create({
        form: {
          ...AutoMovieArchetypeStorage.FORMS.bookcase,
          name: "cupboard",
          front: "doors",
          hinges: "left",
          shelves: 2,
        },
        ...AutoMovieArchetypeStorage.REFERENCE.wardrobe,
        width: 0.5,
        height: 1.2,
        plinth: 0.08,
        pullHeight: 0.8,
        swing: 110,
        mass: 28,
      }),
    state: travelEndState("door"),
    promises: [
      RESTING_PROMISE,
      spanPromise("y", "height"),
      // The door ends over the base board, and the lowest shelf lies on it.
      partReaches("door", "y", "min", 0.08, 1e-6),
      partReaches("shelf-1", "y", "min", 0.08, 1e-6),
      ...placedAt("doorPull", { y: 0.8 }),
      travelPromise("door"),
      MASS_PROMISE,
    ],
  },
  // Drawers on legs, which have no name here either.
  "storage-own-parts-drawers-on-legs": {
    create: () =>
      AutoMovieArchetypeStorage.create({
        form: {
          ...AutoMovieArchetypeStorage.FORMS.chest,
          name: "lowboy",
          base: "legs",
          drawers: 2,
        },
        ...AutoMovieArchetypeStorage.REFERENCE.chest,
        height: 0.5,
        legs: 0.2,
        legWidth: 0.04,
        travel: 0.35,
        mass: 24,
      }),
    state: travelEndState("drawer1"),
    promises: [
      RESTING_PROMISE,
      // Two bays of 0.25 m over legs of 0.2 m.
      ...placedAt("drawer1", { y: 0.325 }),
      ...placedAt("drawer2", { y: 0.575 }),
      ...placedAt("top", { y: 0.7 }),
      travelPromise("drawer1"),
      MASS_PROMISE,
    ],
  },
};
