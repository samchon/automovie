import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";
import { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";
import { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One inch, metres. */
const INCH: number = 0.0254;

/** One foot, metres. */
const FOOT: number = 12 * INCH;

/** The lanes, tables and courts the games are played on. */
export const courtCases: Readonly<Record<string, IArchetypeCase>> = {
  "court-bowling-lane": {
    create: () => AutoMovieArchetypeBowlingLane.create({ ...SPORT_INPUTS.bowlingLane, location: { file: "src/executable/cases/courtCases.ts", line: 19, column: 87 } }, 3),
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
    create: () => AutoMovieArchetypeCueTable.create({ ...SPORT_INPUTS.cueTable, location: { file: "src/executable/cases/courtCases.ts", line: 57, column: 81 } }, 3),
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
  "court-table-tennis": {
    create: () => AutoMovieArchetypeTableTennisTable.create({ ...SPORT_INPUTS.tableTennisTable, location: { file: "src/executable/cases/courtCases.ts", line: 95, column: 97 } }, 1),
    promises: [
      {
        name: "the playing surface stands the ITTF's 76 cm above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "surface" },
          along: "y",
        },
        equals: 0.76,
        within: 1e-9,
      },
      {
        name: "the net tops the surface's 15.25 cm",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "net" },
          along: "y",
        },
        equals: 0.76 + 0.1525,
        within: 1e-9,
      },
      {
        name: "the two end lines stand the ITTF's 2.74 m apart",
        read: {
          type: "distance",
          from: { site: "end" },
          to: { site: "far" },
        },
        equals: 2.74,
        within: 1e-9,
      },
      {
        name: "the playing surface is the ITTF's 1.525 m wide",
        read: { type: "size", site: "surface", of: "width" },
        equals: 1.525,
        within: 1e-9,
      },
    ],
  },
  "court-volleyball-net": {
    create: () => AutoMovieArchetypeVolleyballNet.create({ ...SPORT_INPUTS.volleyballNet, location: { file: "src/executable/cases/courtCases.ts", line: 138, column: 91 },  net: "men" }, 1),
    promises: [
      {
        name: "the men's net top stands the FIVB's 2.43 m above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["net"], align: { y: "max" } },
          along: "y",
        },
        equals: 2.43,
        within: 1e-9,
      },
      {
        name: "the net spans the FIVB's 9.50 to 10 m",
        read: { type: "extent", parts: ["net"], along: "x" },
        least: 9.5,
        most: 10,
      },
      {
        name: "the left post grip spans its post height",
        read: { type: "size", site: "leftPost", of: "length" },
        equals: { read: { type: "dimension", id: "post" } },
        within: 1e-9,
      },
      {
        name: "the right post grip spans its post height",
        read: { type: "size", site: "rightPost", of: "length" },
        equals: { read: { type: "dimension", id: "post" } },
        within: 1e-9,
      },
    ],
  },
  "court-padel": {
    create: () => AutoMovieArchetypePadelCourt.create({ ...SPORT_INPUTS.padelCourt, location: { file: "src/executable/cases/courtCases.ts", line: 172, column: 85 } }, 1),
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
    create: () => AutoMovieArchetypeSquashCourt.create({ ...SPORT_INPUTS.squashCourt, location: { file: "src/executable/cases/courtCases.ts", line: 210, column: 87 } }, 1),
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
