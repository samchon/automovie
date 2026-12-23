import { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { padPromises } from "./internal/padPromises";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const R = AutoMovieArchetypeIroningSet.REFERENCE;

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
    refused: "Fingers need room between the handle and the dial.",
  },
  "ironing-set-dial-wider-than-body": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 84, column: 19 }, kind: "clothesIron", ...R.clothesIron, soleWidth: 0.069 }, 1),
    refused: "The dial sits on the body.",
  },
  "ironing-set-legs-too-thick-to-cross": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 88, column: 19 }, kind: "ironingBoard", ...R.ironingBoard, legDiameter: 0.04 }, 1),
    refused: "The inner frame passes between the outer tubes.",
  },
  "ironing-set-nose-longer-than-board": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 92, column: 19 }, kind: "ironingBoard", ...R.ironingBoard, noseLength: 1.3 }, 1),
    refused: "The nose is part of the board's length.",
  },
  "ironing-set-button-wider-than-bar": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 96, column: 19 }, kind: "clothesIron", ...R.clothesIron, buttonDiameter: 0.04 }, 1),
    refused: "The button stands in the handle's bar.",
  },
  "ironing-set-board-lower-than-its-frames": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 100, column: 19 }, kind: "ironingBoard", ...R.ironingBoard, height: 0.05 }, 1),
    refused: "The folded frames lie between floor and top.",
  },
};
