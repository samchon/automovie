import { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import type { IArchetypeCase } from "./IArchetypeCase";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";
import { refusalCases } from "./internal/refusalCases";

const BOAT: AutoMovieArchetypeDinghy.IParams = {
  location: { file: "src/executable/cases/dinghyCases.ts", line: 6, column: 50 },
  ...WATERCRAFT_INPUTS.dinghy,
};

/** A dinghy with its boom out, its sheet swung and its block lifted. */
export const dinghyCases: Readonly<Record<string, IArchetypeCase>> = {
  "dinghy-trimmed-sheet": {
    create: () =>
      AutoMovieArchetypeDinghy.create({
        location: {
          file: "src/executable/cases/dinghyCases.ts",
          line: 9,
          column: 7,
        },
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
        name: "the cockpit floor stands off both sides",
        read: { type: "gap", from: ["cockpit"], to: ["shell-left", "shell-right", "transom"] },
        least: 0.002,
      },
    ],
  },
  ...refusalCases((change) => AutoMovieArchetypeDinghy.create({ ...BOAT, ...change }), {
    "dinghy-board-behind-the-flat-bottom": [
      { boardAhead: 0.7 },
      "The daggerboard's slot lies in the flat of the bottom.",
    ],
    "dinghy-boom-under-the-raised-board": [
      { gooseneck: 0.7 },
      "The boom swings over the raised daggerboard.",
    ],
  }),
};
