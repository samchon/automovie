import { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The instruments played with the hands. */
export const instrumentCases: Readonly<Record<string, IArchetypeCase>> = {
  "instrument-violin": {
    create: () => AutoMovieArchetypeViolin.create({}, 1),
    promises: [
      {
        name: "the violin weighs its mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "an outer string is the scale long, a hair more for its slant",
        read: { type: "size", site: "string1", of: "length" },
        least: { read: { type: "dimension", id: "scale" } },
        most: { read: { type: "dimension", id: "scale" }, times: 1.02 },
      },
      {
        name: "the strings lie across the neck, the first and the fourth apart",
        read: {
          type: "distance",
          from: { site: "string1" },
          to: { site: "string4" },
          along: "z",
        },
        least: 0.01,
      },
    ],
  },
  "instrument-side-drum": {
    create: () => AutoMovieArchetypeSideDrum.create({}, 1),
    promises: [
      {
        name: "the side drum weighs its mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "the batter head's face looks up",
        read: {
          type: "angle",
          from: { site: "head", axis: "y" },
          to: "y",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "instrument-guitar": {
    create: () => AutoMovieArchetypeGuitar.create({}, 1),
    promises: [
      {
        name: "the guitar weighs its mass dimension",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      {
        name: "an outer string is the scale long, a hair more for its slant",
        read: { type: "size", site: "string1", of: "length" },
        least: { read: { type: "dimension", id: "scale" } },
        most: { read: { type: "dimension", id: "scale" }, times: 1.001 },
      },
      {
        name: "the high string lies on the -Z edge, the low one across the neck from it",
        read: {
          type: "distance",
          from: { site: "string1" },
          to: { site: "string6" },
          along: "z",
        },
        least: 0.03,
      },
      {
        name: "the twelfth fret's contact lies the equal-temperament distance below the first",
        read: {
          type: "distance",
          from: { site: "fret12" },
          to: { site: "fret1" },
          along: "x",
        },
        equals: {
          read: { type: "dimension", id: "scale" },
          times: 0.4570713828,
        },
        within: 1e-6,
      },
      ...Array.from({ length: 20 }, (_, i) => i + 1).map(
        (n): IArchetypePromise => ({
          name: `fret${n}'s contact lies midway between fret ${n} and the one before it, below the nut`,
          read: {
            type: "distance",
            from: { site: `fret${n}` },
            to: { parts: ["neck"], align: { x: "max" } },
            along: "x",
          },
          equals: {
            read: { type: "dimension", id: "scale" },
            times: 1 - (2 ** (-n / 12) + 2 ** (-(n - 1) / 12)) / 2,
          },
          within: 1e-6,
        }),
      ),
      {
        name: "an outer string leans from the neck's line by under a degree",
        read: {
          type: "angle",
          from: { site: "neck", axis: "x" },
          to: { site: "string1", axis: "x" },
        },
        most: 1,
      },
    ],
  },
};
