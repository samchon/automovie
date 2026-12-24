import { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";

const R = AutoMovieArchetypeMakeupItem.REFERENCE;
/** Where the cases of other sizes are written. */
const LOCATION = { file: "src/executable/cases/makeupItemCases.ts", line: 85, column: 3 } as const;
const create = AutoMovieArchetypeMakeupItem.create;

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
  "makeup-item-mascara-tube": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 39, column: 19 }, kind: "mascaraTube", ...R.mascaraTube }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("wandSeat", "y", 0), spanPromise("x", "tubeDiameter", ["tube"]),
      { name: "the wand's cap lands at the tube's length", read: { type: "distance", from: { at: {} }, to: { site: "wandSeat" }, along: "y" }, equals: { read: { type: "dimension", id: "tubeLength" } } },
      { name: "the neck is open for the brush", read: { type: "crossings", from: { site: "wandSeat", offset: { y: -0.068 } }, to: { site: "wandSeat", offset: { y: 0.05 } } }, equals: 0 },
    ],
  },
  "makeup-item-mascara-wand": {
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 47, column: 19 }, kind: "mascaraWand", ...R.mascaraWand }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the cap lies on the table", read: { type: "extent", parts: ["capSkirt"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the brush lies on the table", read: { type: "extent", parts: ["brush"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the brush points along the cap", read: { type: "angle", from: { site: "wandTip", axis: "y" }, to: { site: "capGrip", axis: "x" } }, equals: 0, within: 1e-5 },
      { name: "the cap's rim faces away from the brush", read: { type: "angle", from: { site: "seat", axis: "y" }, to: { site: "wandTip", axis: "y" } }, equals: 180, within: 1e-5 },
      { name: "the rod and brush reach beyond the rim", read: { type: "distance", from: { site: "seat" }, to: { site: "wandTip" } }, equals: { read: { type: "dimension", id: "stemLength" }, plus: { read: { type: "dimension", id: "brushLength" } } }, within: 1e-9 },
      { name: "the skirt is open round the rod", read: { type: "gap", from: ["stem"], to: ["capSkirt"] }, least: 0.001 },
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
    create: () => AutoMovieArchetypeMakeupItem.create({ location: { file: "src/executable/cases/makeupItemCases.ts", line: 70, column: 19 }, kind: "mascaraTube", ...R.mascaraTube, capDiameter: 0.024 }, 1),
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
  "makeup-item-compact-small-open": {
    create: () => create({ location: LOCATION, kind: "compactMirror", diameter: 0.06, thickness: 0.016, mass: 0.05 }, 1),
    state: travelEndState("lid"),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "diameter"),
      { name: "nothing covers the pan", read: { type: "crossings", from: { site: "pan", offset: { y: 0.0005 } }, to: { site: "pan", offset: { y: 0.2 } } }, equals: 0 },
    ],
  },
  "makeup-item-brush-for-eyes": {
    create: () => create({ location: LOCATION, kind: "makeupBrush", handleLength: 0.15, handleDiameter: 0.008, buttDiameter: 0.007, ferruleLength: 0.02, ferruleDiameter: 0.006, bristleLength: 0.012, bristleDiameter: 0.01, bristleBelly: 0.004, bristleTip: 0.002, mass: 0.008 }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the butt lies on the table", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the bristles lie on the table", read: { type: "extent", parts: ["bristles"], along: "y", end: "min" }, most: 1e-4 },
      { name: "handle, ferrule and bristles follow one another", read: { type: "distance", from: { parts: ["handle"], align: { z: "min" } }, to: { site: "tip" }, along: "z" }, equals: 0.182, within: 1e-3 },
    ],
  },
  "makeup-item-mascara-tube-slim": {
    create: () => create({ location: LOCATION, kind: "mascaraTube", tubeLength: 0.09, tubeDiameter: 0.014, wallThickness: 0.001, capLength: 0.03, capDiameter: 0.013, neckLength: 0.012, mass: 0.012 }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "tubeDiameter", ["tube"]), spanPromise("y", "neckLength", ["neck"]),
      { name: "the wand's cap lands at the tube's length", read: { type: "distance", from: { at: {} }, to: { site: "wandSeat" }, along: "y" }, equals: { read: { type: "dimension", id: "tubeLength" } } },
      { name: "the neck is open for the brush", read: { type: "crossings", from: { site: "wandSeat", offset: { y: -0.085 } }, to: { site: "wandSeat", offset: { y: 0.05 } } }, equals: 0 },
    ],
  },
  "makeup-item-mascara-wand-slim": {
    create: () => create({ location: LOCATION, kind: "mascaraWand", tubeLength: 0.09, wallThickness: 0.001, capLength: 0.03, capDiameter: 0.013, skirtDepth: 0.014, stemLength: 0.05, stemDiameter: 0.002, brushLength: 0.03, brushDiameter: 0.007, mass: 0.006 }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the brush lies on the table", read: { type: "extent", parts: ["brush"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the rod and brush reach beyond the rim", read: { type: "distance", from: { site: "seat" }, to: { site: "wandTip" } }, equals: 0.08, within: 1e-9 },
      { name: "the fingers hold the cap beyond its skirt", read: { type: "size", site: "capGrip", of: "length" }, equals: 0.016, within: 1e-9 },
      { name: "the skirt is open round the rod", read: { type: "gap", from: ["stem"], to: ["capSkirt"] }, least: 0.001 },
    ],
  },
  ...refusalCases((change: Readonly<Partial<Record<AutoMovieArchetypeMakeupItem.BrushOpenDimension, number>>>) => create({ location: LOCATION, kind: "makeupBrush", ...R.makeupBrush, ...change }, 1), {
    "makeup-item-butt-wider-than-handle": [{ buttDiameter: 0.014 }, "The handle narrows toward its butt."],
    "makeup-item-belly-beyond-the-tip": [{ bristleBelly: 0.05 }, "The bristles are widest before their tip."],
    "makeup-item-tip-wider-than-head": [{ bristleTip: 0.04 }, "The bristles close toward their tip."],
  }),
  ...refusalCases((change: Readonly<{ neckLength?: number; tubeLength?: number }>) => create({ location: LOCATION, kind: "mascaraTube", ...R.mascaraTube, ...change }, 1), {
    "makeup-item-mascara-neck-longer-than-cap": [{ neckLength: 0.04 }, "The neck ends inside the cap."],
    "makeup-item-mascara-tube-without-a-hollow": [{ tubeLength: 0.005 }, "The tube is hollow between its bottom and its shoulder."],
  }),
  ...refusalCases((change: Readonly<{ skirtDepth?: number }>) => create({ location: LOCATION, kind: "mascaraWand", ...R.mascaraWand, ...change }, 1), {
    "makeup-item-mascara-skirt-through-the-cap": [{ skirtDepth: 0.034 }, "The cap is closed beyond its skirt."],
  }),
};
