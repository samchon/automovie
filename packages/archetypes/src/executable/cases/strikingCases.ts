import { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One inch, metres. */
const INCH: number = 0.0254;

/** The sticks, bats and clubs that strike, and the wicket they strike at. */
export const strikingCases: Readonly<Record<string, IArchetypeCase>> = {
  "sport-cricket-bat": {
    create: () => AutoMovieArchetypeCricketBat.create({}, 3),
    promises: [
      {
        name: "the bat stands at the Law's length with the blade's toe on the floor",
        read: { type: "extent", along: "y" },
        equals: 0.9652,
        within: 1e-9,
      },
      {
        name: "the blade is cut at the Law's width",
        read: { type: "extent", parts: ["blade"], along: "x" },
        equals: 0.108,
        within: 1e-9,
      },
    ],
  },
  "sport-cricket-wicket": {
    create: () => AutoMovieArchetypeCricketWicket.create({}, 4),
    promises: [
      {
        name: "the outer edges of the stumps stand 9 in apart",
        read: {
          type: "extent",
          parts: ["leftStump", "middleStump", "rightStump"],
          along: "x",
        },
        equals: 9 * INCH,
        within: 1e-12,
      },
      {
        name: "the stumps' tops are 28 in above the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["middleStump"], align: { y: "max" } },
          along: "y",
        },
        equals: 28 * INCH,
        within: 1e-12,
      },
    ],
  },
  "sport-cue": {
    create: () => AutoMovieArchetypeCue.create({}, 1),
    promises: [
      {
        name: "the cue is 58 in long",
        read: { type: "extent", along: "x" },
        equals: 58 * INCH,
        within: 1e-12,
      },
      {
        name: "the butt ends at the joint, the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["butt"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "sport-field-hockey-stick": {
    create: () => AutoMovieArchetypeFieldHockeyStick.create({}, 3),
    promises: [
      {
        name: "the stick is the rule's 1.05 m long",
        read: { type: "extent", along: "y" },
        equals: 1.05,
        within: 1e-9,
      },
      {
        name: "the head is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "sport-golf-club-iron": {
    create: () => AutoMovieArchetypeGolfClub.create({ kind: "iron" }, 2),
    promises: [
      {
        name: "the head is soled on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the shaft rises from the head's top",
        read: {
          type: "distance",
          from: { parts: ["head"], align: { y: "max" } },
          to: { parts: ["shaft"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "sport-golf-tee": {
    create: () => AutoMovieArchetypeGolfTee.create({ height: 0.0214 }, 7),
    promises: [
      {
        name: "the tee rests on the turf",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the ball's seat is at the chosen height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "y",
        },
        equals: 0.0214,
        within: 1e-12,
      },
    ],
  },
  "sport-ice-hockey-stick": {
    create: () => AutoMovieArchetypeIceHockeyStick.create({}, 3),
    promises: [
      {
        name: "the stick is the rule's 1.63 m long",
        read: { type: "extent", along: "y" },
        equals: 1.63,
        within: 1e-9,
      },
      {
        name: "the blade reaches 0.32 m forward from the heel",
        read: { type: "extent", parts: ["blade"], along: "x" },
        equals: 0.32,
        within: 1e-9,
      },
    ],
  },
};
