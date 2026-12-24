import { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import type { IArchetypeCase } from "./IArchetypeCase";
import { travelPromise } from "./internal/travelPromise";
import { travelEndState } from "./internal/travelEndState";

/**
 * An authored 8 by 4 m transport with a 1.4 by 2.1 m hatch over a 3 m walkway,
 * and a tight cabin that seats its crew facing the console.
 */
export const spacecraftCases: Readonly<Record<string, IArchetypeCase>> = {
  "spacecraft-civilian-transport": {
    create: () =>
      AutoMovieArchetypeSpacecraft.create(
        {
          location: { file: "src/executable/cases/spacecraftCases.ts", line: 11, column: 7 },
          id: "civilian-transport",
          length: 8,
          width: 4,
          cabinHeight: 2.75,
          hatchWidth: 1.4,
          hatchHeight: 2.1,
          walkwayLength: 3,
        },
        18,
      ),
    promises: [
      {
        name: "the boarding opening stands at the rear, 4 m behind the middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "boardingOpening" },
          along: "z",
        },
        equals: -4,
        within: 0.001,
      },
      {
        name: "the walkway is flush with the cabin floor",
        read: {
          type: "distance",
          from: { site: "cabinFloor" },
          to: { site: "boardingWalkway" },
          along: "y",
        },
        equals: 0,
        within: 0.001,
      },
      {
        name: "the threshold is at the cabin floor",
        read: {
          type: "distance",
          from: { site: "cabinFloor" },
          to: { site: "boardingOpening" },
          along: "y",
        },
        equals: 0,
        within: 0.001,
      },
    ],
  },
  "spacecraft-tight-cabin": {
    create: () =>
      AutoMovieArchetypeSpacecraft.create(
        {
          location: { file: "src/executable/cases/spacecraftCases.ts", line: 62, column: 7 },
          width: 3.4,
          length: 6,
          cabinHeight: 2.45,
          hatchWidth: 1.6,
          hatchHeight: 2.2,
        },
        20,
      ),
    promises: [
      {
        name: "the crew sits behind the console and faces it",
        read: {
          type: "distance",
          from: { site: "crewSeat" },
          to: { site: "controlConsole" },
          along: "z",
        },
        least: 0,
      },
    ],
  },
  "spacecraft-of-an-author": {
    create: () =>
      AutoMovieArchetypeSpacecraft.create({
        location: { file: "src/executable/cases/spacecraftCases.ts", line: 91, column: 7 },
        sizes: "specimen",
        length: 12,
        width: 6,
        cabinHeight: 3.5,
        hatchWidth: 1.1,
        hatchHeight: 2,
        walkwayLength: 1,
        walkway: false,
        engines: true,
        build: {
          skin: 0.05,
          nose: { length: 0.4, width: 0.5, sill: 0.4, windscreen: 0.3 },
        },
      }),
    state: travelEndState({
      boardingHatch: "travel",
      attitudePitch: "travel",
      attitudeRoll: "reverse",
      thrust: "travel",
    }),
    promises: [
      travelPromise("attitudePitch"),
      travelPromise("attitudeRoll", "reverse"),
      travelPromise("thrust"),
      {
        name: "the nose takes four tenths of 12 m",
        read: { type: "size", site: "cabinFloor", of: "depth" },
        equals: 7.2,
        within: 1e-9,
      },
      {
        name: "the windscreen is half as wide as the 6 m cabin",
        read: { type: "extent", parts: ["windscreen"], along: "x" },
        equals: 3,
        within: 1e-9,
      },
      {
        name: "the bells stand half a metre behind the rear wall",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["engine-port", "engine-starboard"], align: { z: "min" } },
          along: "z",
        },
        equals: -6.5,
        within: 1e-9,
      },
      {
        name: "the stick tilted forward leaves the lever free",
        read: { type: "gap", from: ["attitude-stick"], to: ["thrust-lever"] },
        least: 0.2,
      },
    ],
  },
  "spacecraft-hatch-over-its-cabin": {
    create: () =>
      AutoMovieArchetypeSpacecraft.create(
        {
          location: { file: "src/executable/cases/spacecraftCases.ts", line: 151, column: 7 },
          sizes: "specimen",
          length: 8,
          width: 4,
          cabinHeight: 2,
          hatchWidth: 1.4,
          hatchHeight: 2.1,
          walkwayLength: 3,
        },
      ),
    faults: "The hatch is no higher than the cabin.",
  },
};
