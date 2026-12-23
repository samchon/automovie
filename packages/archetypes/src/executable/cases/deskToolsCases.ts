import { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { siteSpans } from "./internal/siteSpans";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const R = AutoMovieArchetypeDeskTools.REFERENCE;

/** What desk work needs of its four tools. */
export const deskToolsCases: Readonly<Record<string, IArchetypeCase>> = {
  "desk-tools-stapler": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 16, column: 19 }, kind: "stapler", ...R.stapler }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("z", "length"), spanPromise("x", "width"),
      facingPromise("pressPad", "y", 0), facingPromise("base", "y", 180), facingPromise("throat", "y", 0),
      { name: "paper goes in from the front", read: { type: "angle", from: { site: "throat", axis: "z" }, to: "z" }, equals: 180, within: 1e-6 },
      { name: "the mouth is open", read: { type: "crossings", from: { site: "throat", offset: { y: 0.006, z: -0.01 } }, to: { site: "throat", offset: { y: 0.006, z: 0.12 } } }, equals: 0 },
    ],
  },
  "desk-tools-stapler-pressed": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 25, column: 19 }, kind: "stapler", ...R.stapler }, 1),
    state: travelEndState("pressTop"),
    promises: [
      travelPromise("pressTop"),
      { name: "the magazine meets the anvil", read: { type: "distance", from: { parts: ["anvil"], align: { y: "max" } }, to: { parts: ["magazine"], align: { y: "min" } }, along: "y" }, equals: 0, within: 1e-6 },
    ],
  },
  "desk-tools-stamp": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 33, column: 19 }, kind: "rubberStamp", ...R.rubberStamp }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE, facingPromise("stampFace", "y", 180), ...siteSpans("stampFace", "die"), spanPromise("y", "handleHeight", ["handle"])],
  },
  "desk-tools-ink-pad-shut": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 37, column: 19 }, kind: "inkPad", ...R.inkPad }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("padFace", "y", 0), ...siteSpans("padFace", "pad"),
      { name: "the lid clears the ink", read: { type: "distance", from: { site: "padFace" }, to: { parts: ["lidTop"], align: { y: "min" } }, along: "y" }, least: 0.001 },
      { name: "the pad stands above the rim", read: { type: "distance", from: { parts: ["trayRim"], align: { y: "max" } }, to: { site: "padFace" }, along: "y" }, equals: { read: { type: "dimension", id: "padThickness" } } },
    ],
  },
  "desk-tools-ink-pad-open": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 45, column: 19 }, kind: "inkPad", ...R.inkPad }, 1),
    state: travelEndState("lid"),
    promises: [
      travelPromise("lid"),
      { name: "the open lid stands behind the pad", read: { type: "distance", from: { parts: ["lidRim", "lidTop"], align: { z: "max" } }, to: { parts: ["pad"], align: { z: "min" } }, along: "z" }, least: 0 },
    ],
  },
  "desk-tools-folder-shut": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 53, column: 19 }, kind: "fileFolder", ...R.fileFolder }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "spineHeight"), spanPromise("z", "depth"),
      facingPromise("tabGrip", "x", 0), facingPromise("coverEdge", "x", 0),
      { name: "the spine runs the folder's depth", read: { type: "size", site: "spine", of: "length" }, equals: { read: { type: "dimension", id: "depth" } } },
    ],
  },
  "desk-tools-folder-open": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 61, column: 19 }, kind: "fileFolder", ...R.fileFolder }, 1),
    state: travelEndState("frontCover"),
    promises: [
      travelPromise("frontCover"),
      { name: "the open cover lies on the desk", read: { type: "extent", parts: ["frontCover"], along: "y", end: "min" }, equals: 0, within: 1e-6 },
      { name: "the open cover uncovers the papers", read: { type: "distance", from: { parts: ["frontCover"], align: { x: "max" } }, to: { parts: ["spine"], align: { x: "min" } }, along: "x" }, least: -1e-3 },
    ],
  },
  "desk-tools-stapler-loaded": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 70, column: 19 }, kind: "stapler", ...R.stapler }, 1),
    state: travelEndState("capLift"),
    promises: [
      travelPromise("capLift"),
      { name: "nothing covers the magazine", read: { type: "crossings", from: { at: { y: 0.2, z: -0.03 } }, to: { at: { y: 0.034, z: -0.03 } } }, equals: 0 },
      { name: "the staples lie on the magazine's floor", read: { type: "distance", from: { site: "magazine" }, to: { parts: ["staples"], align: { y: "min" } }, along: "y" }, equals: 0, within: 1e-9 },
    ],
  },
  "desk-tools-large-stapler-pressed": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 79, column: 19 }, kind: "stapler", length: 0.25, width: 0.06, baseHeight: 0.025, armHeight: 0.035, throatHeight: 0.02, mass: 0.6, build: { anvil: 0.15 } }, 1),
    state: travelEndState("pressTop"),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "width"),
      { name: "the magazine meets the anvil", read: { type: "distance", from: { parts: ["anvil"], align: { y: "max" } }, to: { parts: ["magazine"], align: { y: "min" } }, along: "y" }, equals: 0, within: 1e-6 },
    ],
  },
  "desk-tools-large-stamp": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 87, column: 19 }, kind: "rubberStamp", faceWidth: 0.08, faceDepth: 0.04, baseHeight: 0.025, handleHeight: 0.07, handleDiameter: 0.03, mass: 0.15, build: { die: 0.2 } }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, ...siteSpans("stampFace", "die"), spanPromise("y", "handleHeight", ["handle"]),
      { name: "the die is as thick as its author drew it", read: { type: "extent", parts: ["die"], along: "y" }, equals: 0.005 },
    ],
  },
  "desk-tools-large-ink-pad-open": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 94, column: 19 }, kind: "inkPad", width: 0.16, depth: 0.1, trayHeight: 0.02, padThickness: 0.005, lidHeight: 0.012, inset: 0.01, mass: 0.2, build: { opening: 100 } }, 1),
    state: { lid: 100 },
    promises: [RESTING_PROMISE, MASS_PROMISE, travelPromise("lid"), ...siteSpans("padFace", "pad")],
  },
  "desk-tools-landscape-folder-open": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 99, column: 19 }, kind: "fileFolder", width: 0.32, depth: 0.24, coverThickness: 0.002, spineHeight: 0.04, tabWidth: 0.02, tabLength: 0.05, mass: 0.15 }, 1),
    state: travelEndState("frontCover"),
    promises: [
      MASS_PROMISE, spanPromise("z", "depth"),
      { name: "the open cover lies on the desk", read: { type: "extent", parts: ["frontCover"], along: "y", end: "min" }, equals: 0, within: 1e-6 },
    ],
  },
  "desk-tools-ink-pad-inset-past-middle": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 70, column: 19 }, kind: "inkPad", ...R.inkPad, inset: 0.05 }, 1),
    refused: "The pad stays within the tray's depth.",
  },
  "desk-tools-ink-pad-lid-on-the-ink": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 74, column: 19 }, kind: "inkPad", ...R.inkPad, padThickness: 0.006 }, 1),
    refused: "The shut lid clears the inked face.",
  },
  "desk-tools-folder-tab-longer-than-cover": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 78, column: 19 }, kind: "fileFolder", ...R.fileFolder, tabLength: 0.32 }, 1),
    refused: "The tab lies along the fore edge.",
  },
  "desk-tools-stamp-handle-wider-than-mount": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 82, column: 19 }, kind: "rubberStamp", ...R.rubberStamp, handleDiameter: 0.04 }, 1),
    refused: "The handle's foot stands on the mount.",
  },
  "desk-tools-ink-pad-inset-past-width": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 86, column: 19 }, kind: "inkPad", ...R.inkPad, inset: 0.06 }, 1),
    refused: "The pad stays within the tray's width.",
  },
  "desk-tools-stapler-all-front": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 90, column: 19 }, kind: "stapler", ...R.stapler, width: 0.09 }, 1),
    refused: "The arm is longer than its round front.",
  },
  "desk-tools-folder-covers-thicker-than-spine": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 94, column: 19 }, kind: "fileFolder", ...R.fileFolder, coverThickness: 0.011 }, 1),
    refused: "The spine holds both covers apart.",
  },
  "desk-tools-folder-cover-above-desk": {
    create: () => AutoMovieArchetypeDeskTools.create({ location: { file: "src/executable/cases/deskToolsCases.ts", line: 98, column: 19 }, kind: "fileFolder", ...R.fileFolder, width: 0.01 }, 1),
    refused: "The open cover reaches down to the desk.",
  },
};
