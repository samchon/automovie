import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { AutoMovieArchetypeIcePatch } from "../../models/sport/field/AutoMovieArchetypeIcePatch";
import { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { AutoMovieArchetypePuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";
import { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";
import { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One inch, metres. */
const INCH: number = 0.0254;

/** The goals, nets, pool edges and greens the games are played at. */
export const fieldCases: Readonly<Record<string, IArchetypeCase>> = {
  "ice-hockey-goal-zero-pipe": {
    create: () => AutoMovieArchetypeFieldGoal.create({
      ...SPORT_INPUTS.iceHockeyGoal,
      location: { file: "src/executable/cases/fieldCases.ts", line: 22, column: 7 },
      kind: "iceHockeyGoal",
      bar: 0,
    }, 1),
    refused: "Value outside Measure the goal pipe diameter.",
  },
  "field-basketball-hoop": {
    create: () => AutoMovieArchetypeBasketballHoop.create({ ...SPORT_INPUTS.basketballHoop, location: { file: "src/executable/cases/fieldCases.ts", line: 29, column: 93 } }, 1),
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
  // A hoop held at the middle of another of its rods.
  ...Object.fromEntries(
    [22.5, 67.5].map((hold): [string, IArchetypeCase] => [
      `field-basketball-hoop-held-at-${hold}`,
      {
        create: () => AutoMovieArchetypeBasketballHoop.create({ ...SPORT_INPUTS.basketballHoop, location: { file: "src/executable/cases/fieldCases.ts", line: 48, column: 23 }, hold }, 1),
        promises: (["rimLeft", "rimRight"] as const).map((site) => ({
          name: `${site} lies ${hold} degrees round from the ring's front`,
          read: { type: "angle", from: { site, axis: "y" }, to: "z" },
          equals: hold,
          within: 1e-9,
        })),
      },
    ]),
  ),
  "field-football-goal": {
    create: () => AutoMovieArchetypeFieldGoal.create({ ...SPORT_INPUTS.footballGoal, location: { file: "src/executable/cases/fieldCases.ts", line: 44, column: 86 }, kind: "footballGoal" }, 1),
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
    create: () => AutoMovieArchetypePoolEdge.create({ ...SPORT_INPUTS.poolEdge, location: { file: "src/executable/cases/fieldCases.ts", line: 71, column: 81 }, kind: "deckEdge" }, 1),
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
    create: () => AutoMovieArchetypePuttingGreen.create({ ...SPORT_INPUTS.puttingGreen, location: { file: "src/executable/cases/fieldCases.ts", line: 98, column: 89 } }, 4),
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
    create: () => AutoMovieArchetypeTennisNet.create({ ...SPORT_INPUTS.tennisNet, location: { file: "src/executable/cases/fieldCases.ts", line: 120, column: 83 } }, 1),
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
    create: () => AutoMovieArchetypeGoal.create({ ...SPORT_INPUTS.volleyballNet, location: { file: "src/executable/cases/fieldCases.ts", line: 142, column: 82 }, kind: "volleyballNet", net: "men" }, 1),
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
        name: "the net is as long as the FIVB allows, 9.50 to 10 m",
        read: { type: "extent", parts: ["net"], along: "x" },
        least: 9.5,
        most: 10,
      },
    ],
  },
  "field-starting-block": {
    create: () => AutoMovieArchetypeStartingBlock.create({ ...SPORT_INPUTS.startingBlock, location: { file: "src/executable/cases/fieldCases.ts", line: 164, column: 91 } }, 1),
    promises: [
      {
        name: "the rail runs back from its front end at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rail"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the rail stands on the track",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rail"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the front plate stands against the rail's left side",
        read: {
          type: "distance",
          from: { parts: ["rail"], align: { x: "min" } },
          to: { parts: ["frontPlate"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the rear plate stands against the rail's right side",
        read: {
          type: "distance",
          from: { parts: ["rail"], align: { x: "max" } },
          to: { parts: ["rearPlate"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "each plate's foot rests on the top of the rail",
        read: {
          type: "distance",
          from: { parts: ["rail"], align: { y: "max" } },
          to: { parts: ["frontPlate"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the rear foot plate is the spacing behind the front one",
        read: {
          type: "distance",
          from: { parts: ["frontPlate"], align: { z: "min" } },
          to: { parts: ["rearPlate"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "spacing" }, times: -1 },
        within: 1e-6,
      },
      {
        name: "the front plate's face leans back by the set angle",
        read: {
          type: "angle",
          from: { site: "front", axis: "y" },
          to: "z",
        },
        equals: { read: { type: "dimension", id: "angle" } },
        within: 1e-6,
      },
      {
        name: "the rear plate's face leans back by the set angle",
        read: {
          type: "angle",
          from: { site: "rear", axis: "y" },
          to: "z",
        },
        equals: { read: { type: "dimension", id: "angle" } },
        within: 1e-6,
      },
      {
        name: "the two plate faces are parallel",
        read: {
          type: "angle",
          from: { site: "front", axis: "y" },
          to: { site: "rear", axis: "y" },
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "field-ice-patch": {
    create: () => AutoMovieArchetypeIcePatch.create({ location: { file: "src/executable/cases/fieldCases.ts", line: 265, column: 55 },  width: 2.4, length: 4, thickness: 0.025 }, 1),
    promises: [
      {
        name: "the ice surface lies at local Y zero",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "surface" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the slab extends down by its thickness",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "thickness" }, times: -1 },
        within: 1e-9,
      },
      {
        name: "the ice spans its width across and length along",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the ice runs its length along Z",
        read: { type: "extent", along: "z" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
    ],
  },
  "field-throwing-circle-shot": {
    create: () => AutoMovieArchetypeThrowingCircle.create({ ...SPORT_INPUTS.throwingCircle, location: { file: "src/executable/cases/fieldCases.ts", line: 304, column: 93 },  event: "shot" }, 1),
    promises: [
      {
        name: "the thrower stands on the circle's top, its line above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "circle" },
          along: "y",
        },
        equals: SPORT_INPUTS.throwingCircle.lineHeight,
        within: 1e-9,
      },
      {
        name: "the circle's width is its inside diameter",
        read: { type: "size", site: "circle", of: "width" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
      {
        name: "the circle's depth is its inside diameter",
        read: { type: "size", site: "circle", of: "depth" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
    ],
  },
  "field-throwing-circle-javelin": {
    create: () => AutoMovieArchetypeThrowingCircle.create({ ...SPORT_INPUTS.throwingCircle, location: { file: "src/executable/cases/fieldCases.ts", line: 331, column: 93 },  event: "javelin" }, 1),
    promises: [
      {
        name: "the javelin runway ends over the origin on the arc's middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "arc" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the arc lies on the runway's top",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "arc" },
          along: "y",
        },
        equals: SPORT_INPUTS.throwingCircle.lineHeight,
        within: 1e-9,
      },
      {
        name: "the arc's width is the runway width",
        read: { type: "size", site: "arc", of: "width" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the arc's depth is its radius",
        read: { type: "size", site: "arc", of: "depth" },
        equals: { read: { type: "dimension", id: "radius" } },
        within: 1e-9,
      },
    ],
  },
  "field-water-polo-goal": {
    create: () => AutoMovieArchetypeWaterPoloGoal.create({ ...SPORT_INPUTS.waterPoloGoal, location: { file: "src/executable/cases/fieldCases.ts", line: 359, column: 91 } }, 1),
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
