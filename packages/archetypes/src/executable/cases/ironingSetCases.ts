import { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { padPromises } from "./internal/padPromises";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const R = AutoMovieArchetypeIroningSet.REFERENCE;

/** A travel iron of an author's own, every size stated. */
const TRAVEL_IRON = {
  soleLength: 0.19,
  soleWidth: 0.095,
  soleThickness: 0.01,
  bodyHeight: 0.04,
  handleHeight: 0.055,
  handleDiameter: 0.024,
  dialDiameter: 0.028,
  buttonDiameter: 0.01,
  buttonTravel: 0.003,
  heelWidth: 0.08,
  buttonAhead: 0.006,
  dialBehind: 0.02,
  gripRoom: 0.03,
  dialTurn: 180,
  mass: 0.8,
} as const;
/** A low, narrow board of an author's own, its feet and frames stated. */
const OWN_BOARD = {
  height: 0.75,
  boardLength: 1.1,
  boardWidth: 0.33,
  boardThickness: 0.025,
  noseLength: 0.25,
  legDiameter: 0.02,
  restLength: 0.2,
  noseWidth: 0.1,
  restWidth: 0.18,
  rearFoot: 0.4,
  frontFoot: 0.25,
  outerFrameWidth: 0.24,
  innerFrameWidth: 0.18,
  mass: 4.5,
} as const;
/** The lowest point of these parts is on the floor. */
const onFloor = (part: string): IArchetypePromise => ({
  name: `the ${part} is on the floor`,
  read: { type: "extent", parts: [part], along: "y", end: "min" },
  equals: 0, within: 1e-6,
});

/** The axis of a round foot stays half a leg above the floor however far its frame turns. */
const footRolls = (part: string): IArchetypePromise => ({
  name: `the ${part} rolls on the floor`,
  read: { type: "distance", from: { at: {} }, to: { parts: [part] }, along: "y" },
  equals: { read: { type: "dimension", id: "legDiameter" }, times: 0.5 },
  within: 1e-6,
});

/** The top bar of a frame bears the board from below. */
const bears = (part: string): IArchetypePromise => ({
  name: `the ${part} bears the board`,
  read: { type: "distance", from: { parts: [part], align: { y: "max" } }, to: { parts: ["top"], align: { y: "min" } }, along: "y" },
  equals: 0,
  within: 2e-4,
});

/** What pressing needs of an iron and a board. */
export const ironingSetCases: Readonly<Record<string, IArchetypeCase>> = {
  "ironing-set-iron-resting": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 32, column: 19 }, kind: "clothesIron", ...R.clothesIron }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      spanPromise("z", "soleLength"), spanPromise("x", "soleWidth"),
      facingPromise("soleplate", "y", 180), facingPromise("handle", "y", 0), facingPromise("heelRest", "z", 180),
      { name: "the heel plate and the sole end in one plane to stand on", read: { type: "distance", from: { parts: ["heelPlate"], align: { z: "min" } }, to: { parts: ["soleplate"], align: { z: "min" } }, along: "z" }, equals: 0 },
      { name: "a palm fits along the bar", read: { type: "size", site: "handle", of: "length" }, least: 0.1 },
      { name: "fingers pass between bar and dial", read: { type: "gap", from: ["handle"], to: ["dialKnob"] }, least: 0.03 },
    ],
  },
  "ironing-set-iron-controls": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 43, column: 19 }, kind: "clothesIron", ...R.clothesIron }, 1),
    state: { steamButton: R.clothesIron.buttonTravel, dial: 270 },
    promises: [
      travelPromise("steamButton"), travelPromise("dial"),
      ...padPromises("steamButtonPad", "button", "y", "max"),
      { name: "the pressed button still stands above the bar", read: { type: "distance", from: { parts: ["heelPlate"], align: { y: "max" } }, to: { site: "steamButton" }, along: "y" }, equals: R.clothesIron.buttonTravel },
    ],
  },
  "ironing-set-board": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 52, column: 19 }, kind: "ironingBoard", ...R.ironingBoard }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      spanPromise("z", "boardLength", ["top"]), spanPromise("x", "boardWidth", ["top"]),
      facingPromise("boardTop", "y", 0), facingPromise("taperedNose", "y", 0), facingPromise("ironRest", "y", 0),
      { name: "the top is at its height", read: { type: "distance", from: { at: {} }, to: { site: "boardTop" }, along: "y" }, equals: { read: { type: "dimension", id: "height" } } },
      onFloor("outerFoot"), onFloor("innerFoot"), bears("outerTop"), bears("innerTop"),
    ],
  },
  "ironing-set-board-lowered": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 62, column: 19 }, kind: "ironingBoard", ...R.ironingBoard }, 1),
    state: { boardHeight: 0.2 },
    promises: [
      { name: "the top is lowered with its slider", read: { type: "distance", from: { at: {} }, to: { site: "boardTop" }, along: "y" }, equals: R.ironingBoard.height - 0.2 },
      footRolls("outerFoot"), footRolls("innerFoot"), bears("outerTop"), bears("innerTop"),
    ],
  },
  "ironing-set-board-folded": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 70, column: 19 }, kind: "ironingBoard", ...R.ironingBoard }, 1),
    state: travelEndState("boardHeight"),
    promises: [
      travelPromise("boardHeight"), travelPromise("outerFrame"), travelPromise("innerFrame"),
      footRolls("outerFoot"), footRolls("innerFoot"), bears("outerTop"), bears("innerTop"),
      { name: "the folded board is a flat pack", read: { type: "extent", along: "y" }, most: 0.12 },
      { name: "the folded legs stay behind the nose", read: { type: "distance", from: { parts: ["outerTop", "innerFoot"], align: { z: "max" } }, to: { parts: ["top"], align: { z: "max" } }, along: "z" }, least: 0 },
    ],
  },
  "ironing-set-handle-too-low": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 80, column: 19 }, kind: "clothesIron", ...R.clothesIron, handleHeight: 0.03 }, 1),
    faults: "Fingers need room between the handle and the dial.",
  },
  "ironing-set-dial-wider-than-body": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 84, column: 19 }, kind: "clothesIron", ...R.clothesIron, soleWidth: 0.055 }, 1),
    faults: "The dial sits on the body.",
  },
  "ironing-set-legs-too-thick-to-cross": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 88, column: 19 }, kind: "ironingBoard", ...R.ironingBoard, legDiameter: 0.04 }, 1),
    faults: "innerLegLeft enters",
  },
  "ironing-set-iron-own-build": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 91, column: 19 }, kind: "clothesIron", ...R.clothesIron, build: { heel: { crown: 0.5, deep: 0.08 }, dial: 0.4, button: 3 } }, 1),
    promises: [
      RESTING_PROMISE,
      { name: "the heel plate is as thick as its author says", read: { type: "extent", parts: ["heelPlate"], along: "z" }, equals: 0.08 * R.clothesIron.soleLength, within: 1e-9 },
      { name: "the dial is as high as its author says", read: { type: "extent", parts: ["dialKnob"], along: "y" }, equals: 0.4 * R.clothesIron.dialDiameter, within: 1e-9 },
    ],
  },
  "ironing-set-nose-longer-than-board": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 92, column: 19 }, kind: "ironingBoard", ...R.ironingBoard, noseLength: 1.3 }, 1),
    faults: "The nose is part of the board's length.",
  },
  "ironing-set-iron-own-sizes": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 96, column: 19 }, kind: "clothesIron", ...TRAVEL_IRON }, 1),
    state: travelEndState("dial"),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, travelPromise("dial"),
      { name: "the dial turns as far as its author says", read: { type: "travel", joint: "dial" }, equals: TRAVEL_IRON.dialTurn },
      spanPromise("x", "heelWidth", ["heelPlate"]),
      ...placedAt("steamButtonPad", { z: TRAVEL_IRON.buttonAhead }),
      { name: "the dial sits its own way behind the middle", read: { type: "distance", from: { at: {} }, to: { site: "dial" }, along: "z" }, equals: -TRAVEL_IRON.dialBehind },
    ],
  },
  "ironing-set-board-own-sizes": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 97, column: 19 }, kind: "ironingBoard", ...OWN_BOARD }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      onFloor("outerFoot"), onFloor("innerFoot"), bears("outerTop"), bears("innerTop"),
      spanPromise("x", "restWidth", ["restPlate"]), spanPromise("x", "innerFrameWidth", ["innerTop"]), spanPromise("x", "outerFrameWidth", ["outerTop"]),
      { name: "the feet stand their own ways from the middle", read: { type: "distance", from: { parts: ["outerFoot"] }, to: { parts: ["innerFoot"] }, along: "z" }, equals: OWN_BOARD.rearFoot + OWN_BOARD.frontFoot },
    ],
  },
  "ironing-set-board-own-sizes-folded": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 98, column: 19 }, kind: "ironingBoard", ...OWN_BOARD }, 1),
    state: travelEndState("boardHeight"),
    promises: [
      travelPromise("boardHeight"), travelPromise("outerFrame"), travelPromise("innerFrame"),
      footRolls("outerFoot"), footRolls("innerFoot"), bears("outerTop"), bears("innerTop"),
    ],
  },
  "ironing-set-button-past-the-bar": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 99, column: 19 }, kind: "clothesIron", ...R.clothesIron, buttonAhead: 0.02 }, 1),
    faults: "The button stands on the level part of the bar.",
  },
  "ironing-set-dial-behind-the-body": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 99, column: 19 }, kind: "clothesIron", ...R.clothesIron, dialBehind: 0.11 }, 1),
    faults: "The dial sits on the body.",
  },
  "ironing-set-dial-in-the-heel-plate": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 99, column: 19 }, kind: "clothesIron", ...R.clothesIron, dialBehind: 0.101 }, 1),
    faults: "dialKnob enters",
  },
  "ironing-set-heel-wider-than-sole": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 99, column: 19 }, kind: "clothesIron", ...R.clothesIron, heelWidth: 0.13 }, 1),
    faults: "The heel plate is no wider than the sole it stands on.",
  },
  "ironing-set-nose-wider-than-board": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 99, column: 19 }, kind: "ironingBoard", ...R.ironingBoard, noseWidth: 0.4 }, 1),
    faults: "The nose is no wider than the board.",
  },
  "ironing-set-feet-beyond-the-board": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 99, column: 19 }, kind: "ironingBoard", ...R.ironingBoard, rearFoot: 0.65 }, 1),
    faults: "The frames bear the board from below.",
  },
  "ironing-set-button-wider-than-bar": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 96, column: 19 }, kind: "clothesIron", ...R.clothesIron, buttonDiameter: 0.04 }, 1),
    faults: "The button stands in the handle's bar.",
  },
  "ironing-set-board-lower-than-its-frames": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 100, column: 19 }, kind: "ironingBoard", ...R.ironingBoard, height: 0.05 }, 1),
    faults: "The folded frames lie between floor and top.",
  },
};
