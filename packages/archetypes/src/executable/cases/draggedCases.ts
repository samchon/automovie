import { AutoMovieArchetypeDragged } from "../../vehicles/land/AutoMovieArchetypeDragged";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The dragged tools' cases. */
export const draggedCases: Readonly<Record<string, IArchetypeCase>> = {
  "dragged-plough": {
    create: () =>
      AutoMovieArchetypeDragged.create({
        kind: "plough",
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
    ],
  },
  "dragged-log": {
    create: () =>
      AutoMovieArchetypeDragged.create({ kind: "log", length: 4, width: 0.4 }),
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
      AutoMovieArchetypeDragged.create({
        kind: "sledge",
        length: 2,
        width: 0.8,
        height: 0.3,
      }),
    promises: [
      {
        name: "the load beds over nine tenths of the length",
        read: { type: "size", site: "bed", of: "depth" },
        equals: { read: { type: "dimension", id: "length" }, times: 0.9 },
      },
    ],
  },
};
