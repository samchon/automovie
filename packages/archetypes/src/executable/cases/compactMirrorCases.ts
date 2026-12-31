import { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import type { IArchetypeCase } from "./IArchetypeCase";
import { asPartCase } from "./internal/asPartCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";

const R = AutoMovieArchetypeCompactMirror.REFERENCE;
const LID = ["lidRim", "lidCover", "tab", "hingeLid", "hingeLidLeaf"];
const BASE = ["baseFloor", "baseRim", "pan", "hingeLeft", "hingeLeftLeaf", "hingeRight", "hingeRightLeaf"];

/** What a hand needs of a clamshell compact and a hand mirror. */
export const compactMirrorCases: Readonly<Record<string, IArchetypeCase>> = {
  "compact-mirror-clamshell-resting": {
    create: () => asPartCase("compactMirror", AutoMovieArchetypeCompactMirror.part({ kind: "clamshellCompact", ...R.clamshellCompact })),
    promises: [
      RESTING_PROMISE, { name: "the model weighs its mass", read: { type: "mass" }, equals: 0.09 }, { name: "the mirror spans its diameter", read: { type: "extent", along: "x" }, equals: 0.082 }, { name: "the closed case spans its thickness", read: { type: "extent", along: "y" }, equals: 0.0228 }, facingPromise("face", "y", 180), facingPromise("baseGrip", "y", 180), facingPromise("lidTab", "z", 0),
      { name: "the lid's knuckle turns between the base's", read: { type: "gap", from: ["hingeLid"], to: ["hingeLeft", "hingeRight"] }, least: 1e-4 },
      { name: "a finger catches the tab beyond the base", read: { type: "distance", from: { parts: ["baseRim"], align: { z: "max" } }, to: { parts: ["tab"], align: { z: "max" } }, along: "z" }, least: 0.003 },
    ],
  },
  "compact-mirror-clamshell-open": {
    create: () => asPartCase("compactMirror", AutoMovieArchetypeCompactMirror.part({ kind: "clamshellCompact", ...R.clamshellCompact })),
    state: travelEndState("lidHinge"),
    promises: [
      RESTING_PROMISE, facingPromise("face", "y", 30),
      { name: "the open lid clears the base", read: { type: "gap", from: LID, to: BASE }, least: 1e-4 },
      { name: "nothing covers the pan", read: { type: "crossings", from: { at: { y: 0.011 } }, to: { at: { y: 0.2 } } }, equals: 0 },
    ],
  },
  "compact-mirror-hand-mirror-resting": {
    create: () => asPartCase("compactMirror", AutoMovieArchetypeCompactMirror.part({ kind: "handMirror", ...R.handMirror })),
    promises: [
      RESTING_PROMISE, { name: "the model weighs its mass", read: { type: "mass" }, equals: 0.25 }, { name: "the frame spans the diameter", read: { type: "extent", along: "x", parts: ["frame"] }, equals: 0.15 }, facingPromise("face", "y", 0), facingPromise("grip", "y", 0),
      { name: "the glass lies below the frame's face", read: { type: "distance", from: { site: "face" }, to: { parts: ["frame"], align: { y: "max" } }, along: "y" }, least: 0.001 },
      { name: "the head and handle make the whole length", read: { type: "extent", along: "z" }, equals: 0.26 },
      { name: "the hand holds the handle beyond the frame", read: { type: "distance", from: { parts: ["frame"], align: { z: "max" } }, to: { site: "grip" }, along: "z" }, equals: 0.055 },
    ],
  },
  "compact-mirror-small-clamshell-open": {
    create: () => asPartCase("compactMirror", AutoMovieArchetypeCompactMirror.part({ kind: "clamshellCompact", diameter: 0.06, thickness: 0.012, kg: 0.04, build: { opening: 110 } })),
    state: travelEndState("lidHinge"),
    promises: [
      RESTING_PROMISE, { name: "the model weighs its mass", read: { type: "mass" }, equals: 0.04 }, facingPromise("face", "y", 70), { name: "the base rim spans the diameter", read: { type: "extent", along: "x", parts: ["baseRim"] }, equals: 0.06 },
      { name: "the open lid clears the base", read: { type: "gap", from: LID, to: BASE }, least: 5e-5 },
    ],
  },
  "compact-mirror-large-hand-mirror": {
    create: () => asPartCase("compactMirror", AutoMovieArchetypeCompactMirror.part({ kind: "handMirror", diameter: 0.24, thickness: 0.02, frameWidth: 0.03, handleLength: 0.14, handleWidth: 0.035, handleThickness: 0.018, kg: 0.6, build: { back: 0.5 } })),
    promises: [
      RESTING_PROMISE, { name: "the model weighs its mass", read: { type: "mass" }, equals: 0.6 }, { name: "the frame spans the diameter", read: { type: "extent", along: "x", parts: ["frame"] }, equals: 0.24 },
      { name: "the glass is what the frame leaves", read: { type: "size", site: "face", of: "width" }, equals: 0.18 },
      { name: "the glass lies on the back the author gave", read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "y" }, equals: 0.011 },
    ],
  },
};
