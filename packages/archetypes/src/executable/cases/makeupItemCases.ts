import { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";

const R = AutoMovieArchetypeMakeupItem.REFERENCE;

/** What a face needs of a compact, a brush and a mascara wand. */
export const makeupItemCases: Readonly<Record<string, IArchetypeCase>> = {
  "makeup-item-compact-shut": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 14, column: 19 }, kind: "compactMirror", ...R.compactMirror }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "diameter"), spanPromise("y", "thickness"), facingPromise("mirrorFace", "y", 180), facingPromise("pan", "y", 0), facingPromise("grip", "y", 180),
      { name: "the shut mirror clears the powder", read: { type: "distance", from: { site: "pan" }, to: { site: "mirrorFace" }, along: "y" }, least: 0.001 },
    ],
  },
  "makeup-item-compact-open": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 21, column: 19 }, kind: "compactMirror", ...R.compactMirror }, 1),
    state: travelEndState("lid"),
    promises: [
      RESTING_PROMISE, facingPromise("mirrorFace", "y", 30),
      { name: "nothing covers the pan", read: { type: "crossings", from: { site: "pan", offset: { y: 0.0005 } }, to: { site: "pan", offset: { y: 0.2 } } }, equals: 0 },
    ],
  },
  "makeup-item-brush": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 29, column: 19 }, kind: "makeupBrush", ...R.makeupBrush }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the butt lies on the table", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the bristles lie on the table", read: { type: "extent", parts: ["bristles"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the bristles point along the handle", read: { type: "angle", from: { site: "tip", axis: "y" }, to: { site: "grip", axis: "x" } }, equals: 0, within: 1e-5 },
      { name: "the brush lies toward the front", read: { type: "angle", from: { site: "tip", axis: "y" }, to: "z" }, most: 5 },
    ],
  },
  "makeup-item-mascara-standing": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 39, column: 19 }, kind: "mascaraWand", ...R.mascaraWand }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("wandTip", "y", 180), spanPromise("x", "tubeDiameter", ["tube"]),
      { name: "the tube and cap make the whole height", read: { type: "extent", along: "y" }, equals: { read: { type: "dimension", id: "tubeLength" }, plus: { read: { type: "dimension", id: "capLength" } } } },
      { name: "the brush hangs clear of the tube", read: { type: "gap", from: ["brush"], to: ["tube", "tubeBottom"] }, least: 0.001 },
      { name: "the cap's skirt covers the neck", read: { type: "distance", from: { parts: ["neck"], align: { y: "max" } }, to: { parts: ["capSkirt"], align: { y: "max" } }, along: "y" }, least: 0.001 },
      { name: "the neck is open for the brush", read: { type: "crossings", from: { at: { y: 0.1 } }, to: { at: { y: 0.13 } }, parts: ["tube", "shoulder", "neck"] }, equals: 0 },
    ],
  },
  "makeup-item-mascara-drawn": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 49, column: 19 }, kind: "mascaraWand", ...R.mascaraWand }, 1),
    state: travelEndState("wand"),
    promises: [
      RESTING_PROMISE,
      { name: "the brush has left the neck", read: { type: "distance", from: { parts: ["neck"], align: { y: "max" } }, to: { site: "wandTip" }, along: "y" }, least: -1e-9 },
      { name: "the hand on the cap has the wand", read: { type: "distance", from: { site: "wandTip" }, to: { site: "capGrip" }, along: "y" }, equals: { read: { type: "extent", parts: ["stem", "brush"], along: "y" } } },
    ],
  },
  "makeup-item-bristle-thinner-than-ferrule": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 58, column: 19 }, kind: "makeupBrush", ...R.makeupBrush, ferruleDiameter: 0.5 }, 1),
    refused: "The bristles spread from the ferrule.",
  },
  "makeup-item-bristle-thinner-than-handle": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 62, column: 19 }, kind: "makeupBrush", ...R.makeupBrush, handleDiameter: 0.04 }, 1),
    refused: "The brush head is no narrower than the handle it rests with.",
  },
  "makeup-item-mascara-rod-longer-than-tube": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 66, column: 19 }, kind: "mascaraWand", ...R.mascaraWand, stemLength: 0.09 }, 1),
    refused: "The rod and brush fit inside the shut tube.",
  },
  "makeup-item-mascara-cap-wider-than-tube": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 70, column: 19 }, kind: "mascaraWand", ...R.mascaraWand, capDiameter: 0.024 }, 1),
    refused: "The cap stands on the tube's shoulder.",
  },
  "makeup-item-mascara-brush-wider-than-neck": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 74, column: 19 }, kind: "mascaraWand", ...R.mascaraWand, brushDiameter: 0.015 }, 1),
    refused: "The brush passes through the neck.",
  },
  "makeup-item-mascara-rod-wider-than-brush": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 78, column: 19 }, kind: "mascaraWand", ...R.mascaraWand, stemDiameter: 0.01 }, 1),
    refused: "The brush is wider than its rod.",
  },
};
