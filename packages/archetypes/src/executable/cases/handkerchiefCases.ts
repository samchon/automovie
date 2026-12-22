import { AutoMovieArchetypeHandkerchief } from "../../models/props/household/AutoMovieArchetypeHandkerchief";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const R = AutoMovieArchetypeHandkerchief.REFERENCE;

/** The cloth weighs its areal mass over the whole square in either state. */
const CLOTH_MASS: IArchetypePromise = {
  name: "the cloth weighs its areal mass over the opened square",
  read: { type: "mass" },
  equals: R.arealMass * R.sideLength ** 2,
};

/** What a hand needs of a handkerchief, folded or opened. */
export const handkerchiefCases: Readonly<Record<string, IArchetypeCase>> = {
  "handkerchief-folded": {
    create: () => AutoMovieArchetypeHandkerchief.create({ location: { file: "src/executable/cases/handkerchiefCases.ts", line: 20,column: 19 }, ...R }, 1),
    promises: [
      RESTING_PROMISE, CLOTH_MASS,
      facingPromise("centerDab", "y", 0), facingPromise("grip", "z", 0), facingPromise("cornerPinch", "x", 45), facingPromise("pocketFold", "z", 180),
      { name: "three folds leave a quarter of the width", read: { type: "extent", along: "x" }, equals: { read: { type: "dimension", id: "width" }, times: 0.25 } },
      { name: "three folds leave half of the length", read: { type: "extent", along: "z" }, equals: { read: { type: "dimension", id: "length" }, times: 0.5 } },
      { name: "eight layers lie on each other", read: { type: "extent", along: "y" }, equals: { read: { type: "dimension", id: "thickness" }, times: 8 } },
      { name: "the leading fold is as wide as the packet", read: { type: "size", site: "pocketFold", of: "width" }, equals: { read: { type: "extent", along: "x" } } },
    ],
  },
  "handkerchief-draped": {
    create: () => AutoMovieArchetypeHandkerchief.create({ location: { file: "src/executable/cases/handkerchiefCases.ts", line: 31,column: 19 }, ...R, state: "draped" }, 1),
    promises: [
      RESTING_PROMISE, CLOTH_MASS, facingPromise("grip", "y", 0), facingPromise("cornerPinch", "x", 45),
      spanPromise("x", "width", ["panel"]), spanPromise("z", "length", ["panel"]), spanPromise("y", "thickness", ["panel"]),
    ],
  },
  "handkerchief-folds-thicker-than-cloth": {
    create: () => AutoMovieArchetypeHandkerchief.create({ location: { file: "src/executable/cases/handkerchiefCases.ts", line: 38,column: 19 }, ...R, thickness: 0.006 }, 1),
    refused: "The folds are thin beside the cloth.",
  },
};
