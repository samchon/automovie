import { AutoMovieArchetypeHalter } from "../../models/animals/equine/AutoMovieArchetypeHalter";
import type { IArchetypeCase } from "./IArchetypeCase";
import { partReaches } from "./internal/partReaches";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

/** The head the halter is fitted to: 0.6 m from poll to nose, 0.1 m round. */
const HEAD: AutoMovieArchetypeHalter.IHead = { length: 0.6, radius: 0.1 };

/**
 * A halter fitted to a head clears the head all round and stops at the nose,
 * holds its seat at the poll and its grip on the crown, opens at the crown, fits
 * a smaller head in an author's own webbing, and refuses a head without a length
 * and a radius.
 */
export const halterCases: Readonly<Record<string, IArchetypeCase>> = {
  "halter-fits-a-head": {
    create: () => AutoMovieArchetypeHalter.create(HEAD, { location: { file: "src/executable/cases/halterCases.ts", line: 14, column: 19 } }),
    promises: [
      {
        name: "its straps clear the head's width and lie close to it",
        read: { type: "extent", along: "x" },
        least: 2 * HEAD.radius,
        most: 2 * HEAD.radius + 0.03,
      },
      {
        name: "its straps clear the head's depth and lie close to it",
        read: { type: "extent", along: "z" },
        least: 2 * HEAD.radius,
        most: 2 * HEAD.radius + 0.03,
      },
      {
        name: "it begins at the poll and ends before the nose's tip",
        read: { type: "extent", along: "y" },
        most: HEAD.length,
      },
      {
        name: "its seat is at the poll",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "its grip is on the crown, clear of the head",
        read: {
          type: "distance",
          from: { site: "seat" },
          to: { site: "grip" },
        },
        least: HEAD.radius,
      },
    ],
  },
  "halter-unbuckles-at-the-crown": {
    create: () => AutoMovieArchetypeHalter.create(HEAD, { location: { file: "src/executable/cases/halterCases.ts", line: 61, column: 19 } }),
    state: travelEndState("open"),
    promises: [
      travelPromise("open"),
      // The strap is 0.212 m long and turns 120 degrees from the head's back.
      partReaches("crown-dorsal", "z", "min", -0.2836, 1e-4),
    ],
  },
  "halter-fits-a-pony-in-own-webbing": {
    create: () => AutoMovieArchetypeHalter.create(
      { length: 0.45, radius: 0.08 },
      {
        location: { file: "src/executable/cases/halterCases.ts", line: 70, column: 19 },
        build: { width: 0.02, thickness: 0.004, noseband: 0.6, mass: 0.25 },
      },
    ),
    promises: [
      {
        name: "two straps more than the head is wide",
        read: { type: "extent", along: "x" },
        equals: 0.168,
        within: 1e-9,
      },
      {
        // The buckle stands wider than the strap round the poll.
        name: "from the crown's buckle to the lower edge of the noseband",
        read: { type: "extent", along: "y" },
        equals: 0.2975,
        within: 1e-9,
      },
    ],
  },
  "halter-refuses-a-head-without-size": {
    create: () => AutoMovieArchetypeHalter.create({ length: 0, radius: 0 }, { location: { file: "src/executable/cases/halterCases.ts", line: 55, column: 19 } }),
    refused: "Value outside The cheek has positive length between both loops.",
  },
};
