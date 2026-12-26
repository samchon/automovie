import { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import type { IArchetypeCase } from "./IArchetypeCase";

const { length, plank, beam, raise } = AutoMovieArchetypeDrawbridge.REFERENCE;

/** The authored drawbridge, down, up, and with beams that do not fit under it. */
export const drawbridgeCases: Readonly<Record<string, IArchetypeCase>> = {
  "drawbridge-down": {
    create: () => AutoMovieArchetypeDrawbridge.create(),
    promises: [
      {
        name: "the leaf reaches the far edge",
        read: { type: "distance", from: { at: {} }, to: { site: "toe" }, along: "z" },
        equals: length,
        within: 1e-9,
      },
      {
        name: "the deck is level with the gate's floor",
        read: { type: "distance", from: { at: {} }, to: { site: "top" }, along: "y" },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the beams lie on the far ledge",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rest"], align: { y: "max" } },
          along: "y",
        },
        equals: -(plank + beam),
        within: 1e-9,
      },
    ],
  },
  "drawbridge-raised": {
    create: () => AutoMovieArchetypeDrawbridge.create(),
    state: { leaf: raise },
    promises: [
      {
        name: "the raised leaf stands before the gate",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["pin", "leftBeam", "middleBeam", "rightBeam", "plank-0"], align: { z: "min" } },
          along: "z",
        },
        least: -1e-9,
      },
      {
        name: "the toe is up",
        read: { type: "distance", from: { at: {} }, to: { site: "toe" }, along: "y" },
        least: 0.9 * length,
      },
    ],
  },
  "drawbridge-beams-too-wide": {
    create: () => AutoMovieArchetypeDrawbridge.create({ beam: 1 }),
    faults: "Three beams lie side by side under the planks.",
  },
  "drawbridge-custom-build": {
    create: () => AutoMovieArchetypeDrawbridge.create({
      build: {
        planks: 8,
        joint: 0.01,
        sill: { height: 0.3, depth: 0.35 },
        rest: { height: 0.25, depth: 0.3 },
      },
    }),
    promises: [
      {
        name: "the sill has its authored height",
        read: { type: "extent", parts: ["sill"], along: "y" },
        equals: 0.3,
        within: 1e-9,
      },
      {
        name: "the sill has its authored depth",
        read: { type: "extent", parts: ["sill"], along: "z" },
        equals: 0.35,
        within: 1e-9,
      },
      {
        name: "the far rest has its authored height",
        read: { type: "extent", parts: ["rest"], along: "y" },
        equals: 0.25,
        within: 1e-9,
      },
      {
        name: "the eighth plank is present at the authored plank thickness",
        read: { type: "extent", parts: ["plank-7"], along: "y" },
        equals: plank,
        within: 1e-9,
      },
    ],
  },
};
