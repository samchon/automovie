import { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The dragged tools' cases. */
export const draggedCases: Readonly<Record<string, IArchetypeCase>> = {
  "dragged-plough": {
    create: () =>
      AutoMovieArchetypeDragged.create({ location: { file: "src/executable/cases/draggedCases.ts", line: 8, column: 7 },
        kind: "plough", width: 0.25, mass: 60,
        length: 2,
        height: 0.5,
        handleSpread: 0.6,
        handleHeight: 0.9,
      }),
    promises: [
      {
        name: "the traces hook at the clevis, the beam's height up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "coupling" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
      },
      {
        name: "the handles stand a length behind the clevis",
        read: {
          type: "distance",
          from: { site: "leftHandle" },
          to: { site: "coupling" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" } },
      },
      {
        name: "the left handle stands half the spread to the left",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftHandle" },
          along: "x",
        },
        equals: 0.3,
      },
      {
        name: "the handles stand the spread apart",
        read: {
          type: "distance",
          from: { site: "rightHandle" },
          to: { site: "leftHandle" },
          along: "x",
        },
        equals: 0.6,
      },
      {
        name: "the handles stand at their stated height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rightHandle" },
          along: "y",
        },
        equals: 0.9,
      },
    ],
  },
  "dragged-log": {
    create: () =>
      AutoMovieArchetypeDragged.create({ location: { file: "src/executable/cases/draggedCases.ts", line: 70, column: 7 },  kind: "log", mass: 300, length: 4, width: 0.4 }),
    promises: [
      {
        name: "the chain hooks at the log's axis, half its diameter up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "coupling" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "width" }, times: 0.5 },
      },
    ],
  },
  "dragged-sledge": {
    create: () =>
      AutoMovieArchetypeDragged.create({ location: { file: "src/executable/cases/draggedCases.ts", line: 86, column: 7 },
        kind: "sledge", bedLength: 1.8, mass: 80,
        length: 2,
        width: 0.8,
        height: 0.3,
      }),
    promises: [
      {
        name: "the load beds over the whole measured bed",
        read: { type: "size", site: "bed", of: "depth" },
        equals: { read: { type: "extent", parts: ["bed"], along: "z" } },
        within: 1e-9,
      },
      {
        name: "the bed lies inside the sledge's length",
        read: { type: "extent", parts: ["bed"], along: "z" },
        most: { read: { type: "dimension", id: "length" } },
      },
      {
        name: "the bed spans the sledge's width",
        read: { type: "size", site: "bed", of: "width" },
        equals: { read: { type: "dimension", id: "width" } },
      },
      {
        name: "the bed lies at the sledge's height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "bed" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
      },
    ],
  },
  "dragged-harrow-of-no-width": {
    create: () =>
      AutoMovieArchetypeDragged.create({ location: { file: "src/executable/cases/draggedCases.ts", line: 123, column: 7 },  kind: "harrow", mass: 50, length: 1.5, height: 0.15, width: 0 }),
    refused: "Value outside Measured implement dimension.",
  },
};
