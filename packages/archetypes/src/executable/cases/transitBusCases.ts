import { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The transit bus with its stated aisle, its two doorways and their leaves. */
export const transitBusCases: Readonly<Record<string, IArchetypeCase>> = {
  "transit-bus-default": {
    create: () =>
      AutoMovieArchetypeTransitBus.create({
        location: {
          file: "src/executable/cases/transitBusCases.ts",
          line: 8,
          column: 7,
        },
        aisleWidth: 0.59,
      }),
    promises: [
      {
        name: "the aisle is the gap between the opposing cushions",
        read: {
          type: "gap",
          from: ["street-0.98-cushion--1"],
          to: ["curb-0.98-cushion-1"],
        },
        equals: { read: { type: "size", site: "aisle", of: "width" } },
      },
      {
        name: "the front doorway is ahead of the front axle",
        read: {
          type: "distance",
          from: { parts: ["tyre-front-1"] },
          to: { site: "frontDoorway" },
          along: "z",
        },
        least: 1e-9,
      },
      {
        name: "the rear doorway is behind the front axle",
        read: {
          type: "distance",
          from: { parts: ["tyre-front-1"] },
          to: { site: "rearDoorway" },
          along: "z",
        },
        most: -1e-9,
      },
      {
        name: "the rear doorway is ahead of the rear axle",
        read: {
          type: "distance",
          from: { parts: ["tyre-rear-1"] },
          to: { site: "rearDoorway" },
          along: "z",
        },
        least: 1e-9,
      },
    ],
  },
  "transit-bus-front-door-open": {
    create: () =>
      AutoMovieArchetypeTransitBus.create({
        location: {
          file: "src/executable/cases/transitBusCases.ts",
          line: 60,
          column: 7,
        },
        aisleWidth: 0.59,
      }),
    state: { frontDoor: 0.45 },
    promises: [
      {
        name: "the front door's leader opens 0.45 m forward of the doorway's middle",
        read: {
          type: "distance",
          from: { site: "frontDoorway" },
          to: { parts: ["frontDoor-panel"], align: { z: "min" } },
          along: "z",
        },
        equals: 0.45,
      },
      {
        name: "the front door's follower opens 0.45 m back of the doorway's middle",
        read: {
          type: "distance",
          from: { site: "frontDoorway" },
          to: { parts: ["frontDoorFollower-panel"], align: { z: "max" } },
          along: "z",
        },
        equals: -0.45,
      },
    ],
  },
  "transit-bus-rear-door-open": {
    create: () =>
      AutoMovieArchetypeTransitBus.create({
        location: {
          file: "src/executable/cases/transitBusCases.ts",
          line: 94,
          column: 7,
        },
        aisleWidth: 0.59,
      }),
    state: { rearDoor: 0.45 },
    promises: [
      {
        name: "the rear door's leader opens 0.45 m forward of the doorway's middle",
        read: {
          type: "distance",
          from: { site: "rearDoorway" },
          to: { parts: ["rearDoor-panel"], align: { z: "min" } },
          along: "z",
        },
        equals: 0.45,
      },
      {
        name: "the rear door's follower opens 0.45 m back of the doorway's middle",
        read: {
          type: "distance",
          from: { site: "rearDoorway" },
          to: { parts: ["rearDoorFollower-panel"], align: { z: "max" } },
          along: "z",
        },
        equals: -0.45,
      },
    ],
  },
};
