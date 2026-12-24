import { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The racecourse's inner rail, one oval of posts and rail. */
export const raceRailCases: Readonly<Record<string, IArchetypeCase>> = {
  "race-rail-150-m-turns": {
    create: () =>
      AutoMovieArchetypeRaceRail.create({ location: { file: "src/executable/cases/raceRailCases.ts", line: 8, column: 7 },  radius: 150, height: 1.05, post: 0.045, spacing: 8, mass: 20 },
        2,
      ),
    promises: [
      {
        name: "the rail's line is its set height above the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rail-0"], align: { y: "center" } },
          along: "y",
        },
        equals: 1.05,
        within: 1e-6,
      },
      {
        name: "the first post's foot starts the lap on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "start" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the start stands on the first post",
        read: {
          type: "distance",
          from: { site: "start" },
          to: { parts: ["post-0"], align: { x: "center", y: "min", z: "center" } },
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the rail's two straights stand two turn radii apart",
        read: { type: "extent", along: "x" },
        equals: 300.09,
        within: 1e-3,
      },
      {
        name: "a post is twice its radius through",
        read: { type: "extent", parts: ["post-0"], along: "x" },
        equals: 0.09,
        within: 1e-6,
      },
    ],
  },
  "race-rail-of-a-half-mile-track": {
    create: () =>
      AutoMovieArchetypeRaceRail.create({
        location: { file: "src/executable/cases/raceRailCases.ts", line: 61, column: 7 },
        lap: 804.672, radius: 70, height: 1.05, post: 0.045, spacing: 6, mass: 20,
      }),
    promises: [
      {
        // Two straights of half the lap less one half circle, and a turn at either end.
        // The nearest post stands at most half a spacing beside a turn's far point.
        name: "the oval is as long as its lap leaves it, over its posts",
        read: { type: "extent", along: "z" },
        least: 804.672 / 2 - 70 * Math.PI + 140 * Math.cos(3 / 70) + 0.09,
        most: 804.672 / 2 - 70 * Math.PI + 140 + 0.09 + 1e-6,
      },
    ],
  },
  "race-rail-lap-shorter-than-its-turns": {
    create: () =>
      AutoMovieArchetypeRaceRail.create({
        location: { file: "src/executable/cases/raceRailCases.ts", line: 77, column: 7 },
        lap: 900, radius: 150, height: 1.05, post: 0.045, spacing: 8, mass: 20,
      }),
    refused: "lap",
  },
};
