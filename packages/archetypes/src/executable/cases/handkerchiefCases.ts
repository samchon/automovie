import { AutoMovieArchetypeHandkerchief } from "../../models/props/household/AutoMovieArchetypeHandkerchief";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const R = AutoMovieArchetypeHandkerchief.REFERENCE;

/** A larger, thicker cloth of an author's own. */
const OWN: Readonly<AutoMovieArchetypeHandkerchief.ICloth> = {
  sideLength: 0.5,
  thickness: 0.0008,
  arealMass: 0.21,
};
const own = (state: AutoMovieArchetypeHandkerchief.IParams["state"]) =>
  AutoMovieArchetypeHandkerchief.create({
    ...OWN,
    state,
  });
const OWN_MASS: IArchetypePromise = {
  name: "the larger cloth weighs its own areal mass over its own square",
  read: { type: "mass" },
  equals: OWN.arealMass * OWN.sideLength ** 2,
};
/** The cloth weighs its areal mass over the whole square in either state. */
const CLOTH_MASS: IArchetypePromise = {
  name: "the cloth weighs its areal mass over the opened square",
  read: { type: "mass" },
  equals: R.arealMass * R.sideLength ** 2,
};

/** What a hand needs of a handkerchief, folded or opened. */
export const handkerchiefCases: Readonly<Record<string, IArchetypeCase>> = {
  "handkerchief-folded": {
    create: () => AutoMovieArchetypeHandkerchief.create({ ...R }, 1),
    promises: [
      RESTING_PROMISE, CLOTH_MASS,
      facingPromise("centerDab", "y", 0), facingPromise("grip", "z", 0), facingPromise("cornerPinch", "x", 45), facingPromise("pocketFold", "z", 180),
      { name: "three folds leave a quarter of the width", read: { type: "extent", along: "x" }, equals: { read: { type: "dimension", id: "width" }, times: 0.25 } },
      { name: "three folds leave half of the length", read: { type: "extent", along: "z" }, equals: { read: { type: "dimension", id: "length" }, times: 0.5 } },
      { name: "eight layers lie on each other", read: { type: "extent", along: "y" }, equals: { read: { type: "dimension", id: "thickness" }, times: 8 } },
      { name: "the leading fold is as wide as the packet", read: { type: "size", site: "pocketFold", of: "width" }, equals: { read: { type: "extent", along: "x" } } },
    ],
  },
  "handkerchief-unfolded": {
    create: () => AutoMovieArchetypeHandkerchief.create({ ...R }, 1),
    state: {
      quarterFold: 180, quarterFoldOver: 180, halfFold: 180,
      lengthFold1: 180, lengthFold2: 180, lengthFold3: 180, lengthFold4: 180,
    },
    promises: [
      { name: "the opened cloth is its whole side wide", read: { type: "extent", along: "x" }, equals: { read: { type: "dimension", id: "width" } }, within: 1e-9 },
      { name: "the opened cloth is its whole side long", read: { type: "extent", along: "z" }, equals: { read: { type: "dimension", id: "length" } }, within: 1e-9 },
      { name: "the opened cloth is one layer thick", read: { type: "extent", along: "y" }, equals: { read: { type: "dimension", id: "thickness" } }, within: 1e-9 },
    ],
  },
  "handkerchief-draped": {
    create: () => AutoMovieArchetypeHandkerchief.create({ ...R, state: "draped" }, 1),
    promises: [
      RESTING_PROMISE, CLOTH_MASS, facingPromise("grip", "y", 0), facingPromise("cornerPinch", "x", 45),
      spanPromise("x", "width", ["panel"]), spanPromise("z", "length", ["panel"]), spanPromise("y", "thickness", ["panel"]),
    ],
  },
  "handkerchief-own-sizes-folded": {
    create: () => own("folded"),
    promises: [
      RESTING_PROMISE,
      OWN_MASS,
      { name: "the packet is a quarter of its own side wide", read: { type: "extent", along: "x" }, equals: OWN.sideLength / 4 },
      { name: "the packet is half of its own side deep", read: { type: "extent", along: "z" }, equals: OWN.sideLength / 2 },
      { name: "the pinch closes on eight of its own layers", read: { type: "size", site: "grip", of: "aperture" }, equals: 8 * OWN.thickness },
    ],
  },
  "handkerchief-own-sizes-draped": {
    create: () => own("draped"),
    promises: [
      RESTING_PROMISE,
      OWN_MASS,
      { name: "the panel is its own side wide", read: { type: "extent", along: "x" }, equals: OWN.sideLength },
    ],
  },
  "handkerchief-folds-thicker-than-cloth": {
    create: () => AutoMovieArchetypeHandkerchief.create({ ...R, thickness: 0.013 }, 1),
    faults: "The folds are thin beside the cloth.",
  },
};
