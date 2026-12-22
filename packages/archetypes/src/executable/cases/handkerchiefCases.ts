import { AutoMovieArchetypeHandkerchief } from "../../models/props/household/AutoMovieArchetypeHandkerchief";
import type { IArchetypeCase } from "./IArchetypeCase";

const R = AutoMovieArchetypeHandkerchief.REFERENCE;

/** What a hand needs of a handkerchief, folded or opened. */
export const handkerchiefCases: Readonly<Record<string, IArchetypeCase>> = {
  "handkerchief-folded": {
    create: () => AutoMovieArchetypeHandkerchief.create({ location: { file: "src/executable/cases/handkerchiefCases.ts", line: 9, column: 19 }, state: "folded", ...R }, 1),
    promises: [{ name: "the grip faces up", read: { type: "angle", from: { site: "grip", axis: "y" }, to: "y" }, equals: 0, within: 1e-6 }],
  },
  "handkerchief-draped": {
    create: () => AutoMovieArchetypeHandkerchief.create({ location: { file: "src/executable/cases/handkerchiefCases.ts", line: 13, column: 19 }, state: "draped", ...R }, 1),
    promises: [{ name: "the grip faces up", read: { type: "angle", from: { site: "grip", axis: "y" }, to: "y" }, equals: 0, within: 1e-6 }],
  },
  "handkerchief-negative-thickness": {
    create: () => AutoMovieArchetypeHandkerchief.create({ location: { file: "src/executable/cases/handkerchiefCases.ts", line: 17, column: 19 }, state: "folded", ...R, thickness: -0.001 }, 1),
    refused: true,
  },
};
