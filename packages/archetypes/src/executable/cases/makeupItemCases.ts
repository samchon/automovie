import { AutoMovieArchetypeMakeupItem } from "../../templates/props/AutoMovieArchetypeMakeupItem";
import type { IArchetypeCase } from "./IArchetypeCase";
import { asPartCase } from "./internal/asPartCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";

const R = AutoMovieArchetypeMakeupItem.REFERENCE;
const make = (params: AutoMovieArchetypeMakeupItem.IPartParams) =>
  asPartCase("makeupItem", AutoMovieArchetypeMakeupItem.part(params));

/** What a face needs of a brush, a mascara tube and a mascara wand. */
export const makeupItemCases: Readonly<Record<string, IArchetypeCase>> = {
  "makeup-item-brush": {
    create: () => make({ kind: "makeupBrush", ...R.makeupBrush, kg: R.makeupBrush.mass }),
    promises: [
      RESTING_PROMISE, { name: "the brush weighs its mass", read: { type: "mass" }, equals: 0.0495 },
      { name: "the butt lies on the table", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the bristles lie on the table", read: { type: "extent", parts: ["bristles"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the bristles point along the handle", read: { type: "angle", from: { site: "tip", axis: "y" }, to: { site: "grip", axis: "x" } }, equals: 0, within: 1e-5 },
      { name: "the brush lies toward the front", read: { type: "angle", from: { site: "tip", axis: "y" }, to: "z" }, most: 5 },
    ],
  },
  "makeup-item-mascara-tube": {
    create: () => make({ kind: "mascaraTube", ...R.mascaraTube, kg: R.mascaraTube.mass }),
    promises: [
      RESTING_PROMISE, { name: "the tube weighs its mass", read: { type: "mass" }, equals: 0.018 }, facingPromise("wandSeat", "y", 0), { name: "the tube spans its diameter", read: { type: "extent", along: "x", parts: ["tube"] }, equals: 0.018 },
      { name: "the wand's cap lands at the tube's length", read: { type: "distance", from: { at: {} }, to: { site: "wandSeat" }, along: "y" }, equals: 0.0725 },
      { name: "the neck is open for the brush", read: { type: "crossings", from: { site: "wandSeat", offset: { y: -0.068 } }, to: { site: "wandSeat", offset: { y: 0.05 } } }, equals: 0 },
    ],
  },
  "makeup-item-mascara-wand": {
    create: () => make({ kind: "mascaraWand", ...R.mascaraWand, kg: R.mascaraWand.mass }),
    promises: [
      RESTING_PROMISE, { name: "the wand weighs its mass", read: { type: "mass" }, equals: 0.007 },
      { name: "the cap lies on the table", read: { type: "extent", parts: ["capSkirt"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the brush lies on the table", read: { type: "extent", parts: ["brush"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the brush points along the cap", read: { type: "angle", from: { site: "wandTip", axis: "y" }, to: { site: "capGrip", axis: "x" } }, equals: 0, within: 1e-5 },
      { name: "the rod and brush reach beyond the rim", read: { type: "distance", from: { site: "seat" }, to: { site: "wandTip" } }, equals: 0.067, within: 1e-9 },
      { name: "the skirt is open round the rod", read: { type: "gap", from: ["stem"], to: ["capSkirt"] }, least: 0.001 },
    ],
  },
  "makeup-item-brush-for-eyes": {
    create: () => make({ kind: "makeupBrush", handleLength: 0.15, handleDiameter: 0.008, buttDiameter: 0.007, ferruleLength: 0.02, ferruleDiameter: 0.006, bristleLength: 0.012, bristleDiameter: 0.01, bristleBelly: 0.004, bristleTip: 0.002, kg: 0.008 }),
    promises: [
      RESTING_PROMISE, { name: "the brush weighs its mass", read: { type: "mass" }, equals: 0.008 },
      { name: "the butt lies on the table", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the bristles lie on the table", read: { type: "extent", parts: ["bristles"], along: "y", end: "min" }, most: 1e-4 },
      { name: "handle, ferrule and bristles follow one another", read: { type: "distance", from: { parts: ["handle"], align: { z: "min" } }, to: { site: "tip" }, along: "z" }, equals: 0.182, within: 1e-3 },
    ],
  },
  "makeup-item-mascara-tube-slim": {
    create: () => make({ kind: "mascaraTube", tubeLength: 0.09, tubeDiameter: 0.014, wallThickness: 0.001, capLength: 0.03, capDiameter: 0.013, neckLength: 0.012, kg: 0.012 }),
    promises: [
      RESTING_PROMISE, { name: "the tube weighs its mass", read: { type: "mass" }, equals: 0.012 }, { name: "the tube spans its diameter", read: { type: "extent", along: "x", parts: ["tube"] }, equals: 0.014 }, { name: "the neck spans its length", read: { type: "extent", along: "y", parts: ["neck"] }, equals: 0.012 },
      { name: "the wand's cap lands at the tube's length", read: { type: "distance", from: { at: {} }, to: { site: "wandSeat" }, along: "y" }, equals: 0.09 },
      { name: "the neck is open for the brush", read: { type: "crossings", from: { site: "wandSeat", offset: { y: -0.085 } }, to: { site: "wandSeat", offset: { y: 0.05 } } }, equals: 0 },
    ],
  },
  "makeup-item-mascara-wand-slim": {
    create: () => make({ kind: "mascaraWand", wallThickness: 0.001, capLength: 0.03, capDiameter: 0.013, skirtDepth: 0.014, stemLength: 0.05, stemDiameter: 0.002, brushLength: 0.03, brushDiameter: 0.007, kg: 0.006 }),
    promises: [
      RESTING_PROMISE, { name: "the wand weighs its mass", read: { type: "mass" }, equals: 0.006 },
      { name: "the brush lies on the table", read: { type: "extent", parts: ["brush"], along: "y", end: "min" }, most: 1e-4 },
      { name: "the rod and brush reach beyond the rim", read: { type: "distance", from: { site: "seat" }, to: { site: "wandTip" } }, equals: 0.08, within: 1e-9 },
      { name: "the fingers hold the cap beyond its skirt", read: { type: "size", site: "capGrip", of: "length" }, equals: 0.016, within: 1e-9 },
      { name: "the skirt is open round the rod", read: { type: "gap", from: ["stem"], to: ["capSkirt"] }, least: 0.001 },
    ],
  },
};
