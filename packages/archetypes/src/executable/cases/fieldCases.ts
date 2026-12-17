import { AutoMovieArchetypeBasketballHoop } from "../../sport/court/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeTennisNet } from "../../sport/court/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeFieldGoal } from "../../sport/field/AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";
import { AutoMovieArchetypePoolEdge } from "../../sport/field/AutoMovieArchetypePoolEdge";
import { AutoMovieArchetypePuttingGreen } from "../../sport/field/AutoMovieArchetypePuttingGreen";
import { AutoMovieArchetypeWaterPoloGoal } from "../../sport/field/AutoMovieArchetypeWaterPoloGoal";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One inch, metres. */
const INCH: number = 0.0254;

/** The goals, nets, pool edges and greens the games are played at. */
export const fieldCases: Readonly<Record<string, IArchetypeCase>> = {
  "field-basketball-hoop": {
    create: () => AutoMovieArchetypeBasketballHoop.create({}, 1),
    promises: [
      {
        name: "the ring's clear opening faces up",
        read: {
          type: "angle",
          from: { site: "rimOpening", axis: "y" },
          to: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "field-football-goal": {
    create: () => AutoMovieArchetypeFieldGoal.create({ kind: "footballGoal" }, 1),
    promises: [
      {
        name: "the mouth is 7.32 m between the posts",
        read: {
          type: "distance",
          from: { parts: ["post-right"], align: { x: "max" } },
          to: { parts: ["post-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 7.32,
        within: 1e-12,
      },
      {
        name: "the mouth is 2.44 m from the ground to the bar",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["crossbar"], align: { y: "min" } },
          along: "y",
        },
        equals: 2.44,
        within: 1e-12,
      },
    ],
  },
  "field-pool-edge-deck": {
    create: () => AutoMovieArchetypePoolEdge.create({ kind: "deckEdge" }, 1),
    promises: [
      {
        name: "the water line is 0.3 m below the deck",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "water" },
          along: "y",
        },
        equals: -0.3,
        within: 1e-9,
      },
      {
        name: "the wall drops 1.35 m past the water to the pool's floor",
        read: {
          type: "distance",
          from: { site: "water" },
          to: { parts: ["wall"], align: { y: "min" } },
          along: "y",
        },
        equals: -1.35,
        within: 1e-9,
      },
    ],
  },
  "field-putting-green": {
    create: () => AutoMovieArchetypePuttingGreen.create({}, 4),
    promises: [
      {
        name: "the cup bottoms 4 in below the green",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["cupBottom"], align: { y: "max" } },
          along: "y",
        },
        equals: -4 * INCH,
        within: 1e-9,
      },
      {
        name: "the hole is 4.25 in across",
        read: { type: "extent", parts: ["cupBottom"], along: "x" },
        equals: 4.25 * INCH,
        within: 1e-9,
      },
    ],
  },
  "field-tennis-net": {
    create: () => AutoMovieArchetypeTennisNet.create({}, 1),
    promises: [
      {
        name: "the panels span the posts, 0.914 m outside the doubles court on each side",
        read: { type: "extent", parts: ["net-left", "net-right"], along: "x" },
        equals: 10.97 + 2 * 0.914,
        within: 1e-9,
      },
      {
        name: "the panels' top is the 0.914 m centre height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["net-left"], align: { y: "max" } },
          along: "y",
        },
        equals: 0.914,
        within: 1e-9,
      },
    ],
  },
  "field-volleyball-net-men": {
    create: () => AutoMovieArchetypeGoal.create({ kind: "volleyballNet", net: "men" }, 1),
    promises: [
      {
        name: "the net's top is 2.43 m above the floor",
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
        name: "the net is 10 m across the court",
        read: { type: "extent", parts: ["net"], along: "x" },
        equals: 10,
        within: 1e-9,
      },
    ],
  },
  "field-water-polo-goal": {
    create: () => AutoMovieArchetypeWaterPoloGoal.create({}, 1),
    promises: [
      {
        name: "the mouth is 3 m between the posts",
        read: {
          type: "distance",
          from: { parts: ["post-right"], align: { x: "max" } },
          to: { parts: ["post-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 3,
        within: 1e-9,
      },
      {
        name: "the bar is 0.90 m above the water",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["crossbar"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.9,
        within: 1e-9,
      },
    ],
  },
};
