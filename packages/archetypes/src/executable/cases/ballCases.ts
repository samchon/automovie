import { AutoMovieArchetypePuck } from "../../models/sport/ball/AutoMovieArchetypePuck";
import { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { AutoMovieArchetypeOvalBall } from "../../models/sport/equipment/AutoMovieArchetypeOvalBall";
import { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One inch, metres. */
const INCH: number = 0.0254;

/** One ounce, kilograms. */
const OUNCE: number = 0.028349523125;

/** The balls, the pin and the puck the games strike. */
export const ballCases: Readonly<Record<string, IArchetypeCase>> = {
  "ball-bowling-pin": {
    create: () => AutoMovieArchetypeBowlingPin.create({}, 3),
    promises: [
      {
        name: "the pin stands 15 in tall on its base",
        read: { type: "extent", along: "y" },
        equals: 15 * INCH,
        within: 1e-12,
      },
      {
        name: "the belly is 4.766 in across",
        read: { type: "extent", along: "x" },
        equals: 4.766 * INCH,
        within: 1e-12,
      },
      {
        name: "the belly socket sits 4.5 in up, where the pin is widest",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "belly" },
          along: "y",
        },
        equals: 4.5 * INCH,
        within: 1e-12,
      },
      {
        name: "the pin weighs at least USBC's 3 lb 6 oz",
        read: { type: "mass" },
        least: 54 * OUNCE,
      },
      {
        name: "the pin weighs at most USBC's 3 lb 10 oz",
        read: { type: "mass" },
        most: 58 * OUNCE,
      },
    ],
  },
  "ball-dispatch-basketball": {
    create: () => AutoMovieArchetypeBall.create({ kind: "basketball" }, 1),
    promises: [
      {
        name: "the ball rests on the floor and tops at its diameter",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
      {
        name: "the hand grips the ball at its centre across its diameter",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "diameter" }, times: 0.5 },
        within: 1e-9,
      },
      {
        name: "the grip closes on the ball's diameter",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
    ],
  },
  "ball-oval": {
    create: () =>
      AutoMovieArchetypeOvalBall.create(
        { kind: "rugby", length: 0.29, diameter: 0.19 },
        1,
      ),
    promises: [
      {
        name: "the ball lies on the ground",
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
        name: "the ball is centred along X",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { x: "center" } },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "ball-puck": {
    create: () => AutoMovieArchetypePuck.create({}, 3),
    promises: [
      {
        name: "the puck is 76 mm across",
        read: { type: "extent", along: "x" },
        equals: 0.076,
        within: 1e-12,
      },
      {
        name: "the puck is 25 mm thick",
        read: { type: "extent", along: "y" },
        equals: 0.025,
        within: 1e-12,
      },
      {
        name: "the puck lies flat on the ice",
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
        name: "the rim strikes at the puck's +Z edge",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rim" },
          along: "z",
        },
        equals: { read: { type: "extent", along: "z" }, times: 0.5 },
        within: 1e-12,
      },
      {
        name: "the rim strikes half the thickness up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rim" },
          along: "y",
        },
        equals: { read: { type: "extent", along: "y" }, times: 0.5 },
        within: 1e-12,
      },
      {
        name: "the rim spans the puck's whole thickness",
        read: { type: "size", site: "rim", of: "depth" },
        equals: { read: { type: "extent", along: "y" } },
        within: 1e-12,
      },
    ],
  },
  "ball-spherical": {
    create: () => AutoMovieArchetypeSphericalBall.create({}, 2),
    promises: [
      {
        name: "the ball rests on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "ball-water-polo": {
    create: () => AutoMovieArchetypeWaterPoloBall.create({}, 2),
    promises: [
      {
        name: "the ball floats centred on the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "center" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
};
