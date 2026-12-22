import { AutoMovieArchetypeOverheadBin } from "../../models/architecture/interior/AutoMovieArchetypeOverheadBin";
import type { IArchetypeCase } from "./IArchetypeCase";

const REFERENCE = AutoMovieArchetypeOverheadBin.REFERENCE;

/** The overhead bin's door, latch, opening and shelf. */
export const overheadBinCases: Readonly<Record<string, IArchetypeCase>> = {
  "overheadBin-closed": {
    create: () =>
      AutoMovieArchetypeOverheadBin.create({
        location: { file: "src/executable/cases/overheadBinCases.ts", line: 10, column: 7 },
        ...REFERENCE,
      }),
    promises: [
      {
        name: "the bin's underside is its mount height up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["floor"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "mountHeight" } },
        within: 1e-9,
      },
      {
        name: "the shelf faces up",
        read: { type: "angle", from: { site: "shelfSurface", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the latch faces forward",
        read: { type: "angle", from: { site: "latch", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "overheadBin-open": {
    create: () =>
      AutoMovieArchetypeOverheadBin.create({
        location: { file: "src/executable/cases/overheadBinCases.ts", line: 42, column: 7 },
        ...REFERENCE,
      }),
    state: { doorHinge: 90 },
    promises: [
      {
        name: "the open door's latch faces up",
        read: { type: "angle", from: { site: "latch", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "overheadBin-latch-pressed": {
    create: () =>
      AutoMovieArchetypeOverheadBin.create({
        location: { file: "src/executable/cases/overheadBinCases.ts", line: 58, column: 7 },
        ...REFERENCE,
      }),
    state: { latch: REFERENCE.latchTravel },
    promises: [
      {
        name: "the latch reaches its pressed travel",
        read: { type: "travel", joint: "latch" },
        equals: { read: { type: "dimension", id: "latchTravel" } },
        within: 1e-9,
      },
    ],
  },
  "overheadBin-too-thick-a-wall": {
    create: () =>
      AutoMovieArchetypeOverheadBin.create({
        location: { file: "src/executable/cases/overheadBinCases.ts", line: 74, column: 7 },
        ...REFERENCE,
        wall: 0.3,
      }),
    refused: true,
  },
};
