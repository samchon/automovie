import { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import type { IArchetypeCase } from "./IArchetypeCase";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";
import { faultyCases } from "./internal/faultyCases";

const BOAT: AutoMovieArchetypeDinghy.IParams = {
  ...WATERCRAFT_INPUTS.dinghy,
};

/** A dinghy with its boom out, its sheet swung and its block lifted. */
export const dinghyCases: Readonly<Record<string, IArchetypeCase>> = {
  "dinghy-trimmed-sheet": {
    create: () =>
      AutoMovieArchetypeDinghy.create({
        ...WATERCRAFT_INPUTS.dinghy,
      }),
    state: { boom: 31, sheetSwing: 18, sheetLift: 24 },
    promises: [
      {
        name: "the sheet's grip lies along the line from the block to the hand",
        read: {
          type: "angle",
          from: { site: "mainSheet", axis: "x" },
          to: { from: { site: "sheetBlock" }, to: { site: "mainSheet" } },
        },
        equals: 0,
        within: 1.4e-5,
      },
    ],
  },
  "dinghy-with-its-board-up-and-its-helm-over": {
    create: () => AutoMovieArchetypeDinghy.create(BOAT),
    state: { daggerboard: 0.45, rudder: 40, boom: -65, jib: 20 },
    promises: [
      {
        name: "the raised board's foot is level with the hull's bottom",
        read: {
          type: "distance",
          from: { parts: ["keel-fore"], align: { y: "min" } },
          to: { parts: ["daggerboard"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the board slides free in its case",
        read: {
          type: "gap",
          from: ["daggerboard"],
          to: ["trunk-left", "trunk-right", "trunk-fore", "trunk-aft", "shell-left", "shell-right"],
        },
        least: 0.003,
      },
      {
        name: "the rudder turns clear of the transom",
        read: { type: "gap", from: ["rudder-blade", "rudder-head"], to: ["transom"] },
        least: 0.003,
      },
      {
        name: "the boom swings inside the shrouds",
        read: { type: "gap", from: ["boom-beam"], to: ["shroud-left", "shroud-right"] },
        least: 0.02,
      },
    ],
  },
  "dinghy-floor-lies-inside-its-hull": {
    create: () => AutoMovieArchetypeDinghy.create({ ...BOAT, length: 4.2, beam: 1.6, jib: "none" }),
    promises: [
      {
        name: "the sail clew follows the quarter-length mast and the longer boom",
        read: { type: "distance", from: { at: { y: 1.18, z: -1.638 } }, to: { site: "clew" } },
        equals: 0,
      },
      {
        name: "the rudder pivot stays on the raised stern of the longer hull",
        read: { type: "distance", from: { at: { y: 0.31, z: -2.1 } }, to: { site: "rudder" } },
        equals: 0,
      },
      {
        name: "the sheet block remains on the cockpit centreline",
        read: { type: "distance", from: { at: { y: 0.13, z: -0.05 } }, to: { site: "sheetBlock" } },
        equals: 0,
      },
      {
        name: "the sheet hand stays forward of the block at the stated height",
        read: { type: "distance", from: { at: { y: 0.7, z: 0.45 } }, to: { site: "mainSheet" } },
        equals: 0,
      },
      {
        name: "the cockpit floor stands off both sides",
        read: { type: "gap", from: ["cockpit"], to: ["shell-left", "shell-right", "transom"] },
        least: 0.002,
      },
    ],
  },
  "dinghy-own-build": {
    create: () => AutoMovieArchetypeDinghy.create({ ...BOAT, build: { slide: 0.008, boardHead: 0.09 } }),
    promises: [
      {
        name: "the board lies in its case with its author's room",
        read: { type: "gap", from: ["daggerboard"], to: ["trunk-left"] },
        equals: 0.008,
        within: 1e-9,
      },
      {
        name: "the lowered board stands over its case by its author's head",
        read: { type: "distance", from: { parts: ["trunk-left"], align: { y: "max" } }, to: { parts: ["daggerboard"], align: { y: "max" } }, along: "y" },
        equals: 0.09,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases((change) => AutoMovieArchetypeDinghy.create({ ...BOAT, ...change }), {
    "dinghy-board-behind-the-flat-bottom": [
      { boardAhead: 0.7 },
      "The daggerboard's slot lies in the flat of the bottom.",
    ],
    "dinghy-boom-under-the-raised-board": [
      { gooseneck: 0.7 },
      "boom-beam",
    ],
  }),
};
