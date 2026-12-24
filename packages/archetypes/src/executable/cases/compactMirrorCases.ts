import { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";

const R = AutoMovieArchetypeCompactMirror.REFERENCE;
const LID = ["lidRim", "lidCover", "tab", "hingeLid", "hingeLidLeaf"];
const BASE = ["baseFloor", "baseRim", "pan", "hingeLeft", "hingeLeftLeaf", "hingeRight", "hingeRightLeaf"];

/** What a hand needs of a clamshell compact and a hand mirror. */
export const compactMirrorCases: Readonly<Record<string, IArchetypeCase>> = {
  "compact-mirror-clamshell-resting": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 16, column: 19 }, kind: "clamshellCompact", ...R.clamshellCompact }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "diameter"), spanPromise("y", "thickness"), facingPromise("face", "y", 180), facingPromise("baseGrip", "y", 180), facingPromise("lidTab", "z", 0),
      { name: "the lid's knuckle turns between the base's", read: { type: "gap", from: ["hingeLid"], to: ["hingeLeft", "hingeRight"] }, least: 1e-4 },
      { name: "a finger catches the tab beyond the base", read: { type: "distance", from: { parts: ["baseRim"], align: { z: "max" } }, to: { parts: ["tab"], align: { z: "max" } }, along: "z" }, least: 0.003 },
      { name: "the hand spans the base", read: { type: "size", site: "baseGrip", of: "aperture" }, equals: { read: { type: "extent", parts: ["baseRim"], along: "x" } } },
    ],
  },
  "compact-mirror-clamshell-open": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 25, column: 19 }, kind: "clamshellCompact", ...R.clamshellCompact }, 1),
    state: travelEndState("lidHinge"),
    promises: [
      RESTING_PROMISE, facingPromise("face", "y", 30),
      { name: "the open lid clears the base", read: { type: "gap", from: LID, to: BASE }, least: 1e-4 },
      { name: "nothing covers the pan", read: { type: "crossings", from: { at: { y: 0.011 } }, to: { at: { y: 0.2 } } }, equals: 0 },
    ],
  },
  "compact-mirror-hand-mirror-resting": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 34, column: 19 }, kind: "handMirror", ...R.handMirror }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "diameter", ["frame"]), facingPromise("face", "y", 0), facingPromise("grip", "y", 0),
      { name: "the glass lies below the frame's face", read: { type: "distance", from: { site: "face" }, to: { parts: ["frame"], align: { y: "max" } }, along: "y" }, least: 0.001 },
      { name: "the head and handle make the whole length", read: { type: "extent", along: "z" }, equals: { read: { type: "dimension", id: "diameter" }, plus: { read: { type: "dimension", id: "handleLength" } } } },
      { name: "the hand holds the handle beyond the frame", read: { type: "distance", from: { parts: ["frame"], align: { z: "max" } }, to: { site: "grip" }, along: "z" }, equals: { read: { type: "size", site: "grip", of: "length" }, times: 0.5 } },
    ],
  },
  "compact-mirror-small-clamshell-open": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 43, column: 19 }, kind: "clamshellCompact", diameter: 0.06, thickness: 0.012, mass: 0.04, build: { opening: 110 } }, 1),
    state: travelEndState("lidHinge"),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("face", "y", 70), spanPromise("x", "diameter", ["baseRim"]),
      { name: "the open lid clears the base", read: { type: "gap", from: LID, to: BASE }, least: 5e-5 },
    ],
  },
  "compact-mirror-large-hand-mirror": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 51, column: 19 }, kind: "handMirror", diameter: 0.24, thickness: 0.02, frameWidth: 0.03, handleLength: 0.14, handleWidth: 0.035, handleThickness: 0.018, mass: 0.6, build: { back: 0.5 } }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "diameter", ["frame"]),
      { name: "the glass is what the frame leaves", read: { type: "size", site: "face", of: "width" }, equals: 0.18 },
      { name: "the glass lies on the back the author gave", read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "y" }, equals: 0.011 },
    ],
  },
  "compact-mirror-thinner-than-its-hinge": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 43, column: 19 }, kind: "clamshellCompact", ...R.clamshellCompact, thickness: 0.005 }, 1),
    refused: "The case's wall holds the hinge.",
  },
  "compact-mirror-as-tall-as-wide": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 47, column: 19 }, kind: "clamshellCompact", ...R.clamshellCompact, diameter: 0.03 }, 1),
    refused: "The shut case is flatter than it is wide.",
  },
  "compact-mirror-frame-wider-than-mirror": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 51, column: 19 }, kind: "handMirror", ...R.handMirror, frameWidth: 0.1 }, 1),
    refused: "The frame leaves a glass inside it.",
  },
  "compact-mirror-frame-narrower-than-its-bevel": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 55, column: 19 }, kind: "handMirror", ...R.handMirror, frameWidth: 0.003 }, 1),
    refused: "The frame is wide beside its bevelled edge.",
  },
  "compact-mirror-handle-shorter-than-a-hand": {
    create: () => AutoMovieArchetypeCompactMirror.create({ location: { file: "src/executable/cases/compactMirrorCases.ts", line: 59, column: 19 }, kind: "handMirror", ...R.handMirror, handleLength: 0.08 }, 1),
    refused: "A whole hand holds the handle.",
  },
};
