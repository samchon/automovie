import { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";
import { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One inch, metres. */
const INCH: number = 0.0254;

/** One foot, metres. */
const FOOT: number = 12 * INCH;

/** The lanes, tables and courts the games are played on. */
export const courtCases: Readonly<Record<string, IArchetypeCase>> = {
  "court-bowling-lane": {
    create: () => AutoMovieArchetypeBowlingLane.create({}, 3),
    promises: [
      {
        name: "the lane runs from the foul line to the pit at the USBC length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["lane"], align: { z: "max" } },
          along: "z",
        },
        equals: 62 * FOOT + 10.1875 * INCH,
        within: 1e-9,
      },
      {
        name: "the approach runs 15 ft behind the foul line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["approach", "foulLine"], align: { z: "min" } },
          along: "z",
        },
        equals: -15 * FOOT,
        within: 1e-9,
      },
      {
        name: "the headpin stands 60 ft out",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["pin1"] },
          along: "z",
        },
        equals: 60 * FOOT,
        within: 1e-9,
      },
    ],
  },
  "court-cue-table": {
    create: () => AutoMovieArchetypeCueTable.create({}, 3),
    promises: [
      {
        name: "the cabinet stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["cabinet"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the left rail lies against its stretch of the bed",
        read: {
          type: "distance",
          from: { parts: ["bed-side-1--1"], align: { x: "max" } },
          to: { parts: ["rail-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the head rail lies against the bed",
        read: {
          type: "distance",
          from: { parts: ["bed-center"], align: { z: "min" } },
          to: { parts: ["rail-head"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "court-padel": {
    create: () => AutoMovieArchetypePadelCourt.create({}, 1),
    promises: [
      {
        name: "the play area is 20 m between the back walls' inner faces",
        read: {
          type: "distance",
          from: { parts: ["nearBackWall"], align: { z: "max" } },
          to: { parts: ["farBackWall"], align: { z: "min" } },
          along: "z",
        },
        equals: 20,
        within: 1e-12,
      },
      {
        name: "the play area is 10 m between the side walls' inner faces",
        read: {
          type: "distance",
          from: { parts: ["nearLeftHigh"], align: { x: "max" } },
          to: { parts: ["farRightLow"], align: { x: "min" } },
          along: "x",
        },
        equals: 10,
        within: 1e-12,
      },
      {
        name: "the net's centre stands 0.88 m high",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["net"], align: { y: "max" } },
          along: "y",
        },
        equals: 0.88,
        within: 1e-12,
      },
    ],
  },
  "court-squash": {
    create: () => AutoMovieArchetypeSquashCourt.create({}, 1),
    promises: [
      {
        name: "the floor is 9.75 m between the walls' inner faces",
        read: {
          type: "distance",
          from: { parts: ["backWall"], align: { z: "max" } },
          to: { parts: ["frontWall"], align: { z: "min" } },
          along: "z",
        },
        equals: 9.75,
        within: 1e-12,
      },
      {
        name: "the floor is 6.4 m between the side walls' inner faces",
        read: {
          type: "distance",
          from: { parts: ["leftWall"], align: { x: "max" } },
          to: { parts: ["rightWall"], align: { x: "min" } },
          along: "x",
        },
        equals: 6.4,
        within: 1e-12,
      },
      {
        name: "the front wall's out line is 4.57 m high",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["frontWall"], align: { y: "max" } },
          along: "y",
        },
        equals: 4.57,
        within: 1e-12,
      },
      {
        name: "the tin tops 48 cm above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["tin"], align: { y: "max" } },
          along: "y",
        },
        equals: 0.48,
        within: 1e-12,
      },
    ],
  },
};
