import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * The Ergo 3 sheet row at a 410 mm seat: 435 deep, 485 high at the edge, 595 mm
 * wide overall, arms 220 mm up.
 */
export const wheelchairCases: Readonly<Record<string, IArchetypeCase>> = {
  "wheelchair-ergo3-410-7": {
    create: () =>
      AutoMovieArchetypeWheelchair.create({ location: { file: "src/executable/cases/wheelchairCases.ts", line: 11, column: 7 },  kind: "selfPropelled", model: "ergo3-410-7" }, 1),
    promises: [
      {
        name: "the sitter sits on the seat's front edge, 435 mm ahead of the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "z",
        },
        equals: 0.435,
      },
      {
        name: "the seat's edge is 485 mm high",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "y",
        },
        equals: 0.485,
      },
      {
        name: "the arm bars run 220 mm over the seat's edge",
        read: {
          type: "distance",
          from: { site: "seat" },
          to: { parts: ["arm-left"], align: { y: "center" } },
          along: "y",
        },
        equals: 0.22,
        within: 1e-9,
      },
      {
        name: "the forearm rests on top of the arm bar; the bar's thickness is authored",
        read: {
          type: "distance",
          from: { parts: ["arm-left"], align: { y: "max" } },
          to: { site: "leftArm" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the handrims' outer faces lie at half the 595 mm overall width",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["handrim-left"], align: { x: "max" } },
          along: "x",
        },
        equals: 0.595 / 2,
        within: 1e-9,
      },
      {
        name: "each rear wheel spins about its own middle; the wheel's thickness is authored",
        read: {
          type: "distance",
          from: { parts: ["wheel-left"], align: { x: "center" } },
          to: { site: "leftSpin" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the seat's upper face passes the stated edge",
        read: {
          type: "distance",
          from: { parts: ["seat"], align: { y: "max" } },
          to: { site: "seat" },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
      {
        name: "fingers fit between a handrim and its tyre",
        read: { type: "gap", from: ["handrim-left"], to: ["wheel-left"] },
        least: 0.01,
      },
    ],
  },
  "wheelchair-casters-turned": {
    create: () =>
      AutoMovieArchetypeWheelchair.create({ location: { file: "src/executable/cases/wheelchairCases.ts", line: 101, column: 7 }, kind: "selfPropelled", model: "sErgo115-400-7" }, 1),
    state: { leftCasterSwivel: 180, rightCasterSwivel: 90 },
    promises: [
      {
        name: "a caster turned to roll backward leads its pin and clears the footplate",
        read: {
          type: "gap",
          from: ["castor-left", "fork-left-left", "fork-left-right"],
          to: ["footplate-left", "hanger-left"],
        },
        least: 0.02,
      },
      {
        name: "a caster turned sideways clears the rear wheel",
        read: {
          type: "gap",
          from: ["castor-right", "fork-right-left", "fork-right-right"],
          to: ["wheel-right"],
        },
        least: 0.02,
      },
      {
        name: "a turned caster still stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["castor-right"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
    ],
  },
  /** A child's chair on 20-inch wheels, every size its author's. */
  "wheelchair-of-a-childs-size": {
    create: () =>
      AutoMovieArchetypeWheelchair.create({
        location: { file: "src/executable/cases/wheelchairCases.ts", line: 142, column: 7 },
        kind: "selfPropelled", model: "specimen",
        seatWidth: 0.3, seatDepth: 0.32, seatHeight: 0.42, seatTilt: 0,
        backHeight: 0.35, backAngle: 8, armHeight: 0.18, footDrop: 0.3,
        wheelDiameter: 0.508, casterDiameter: 0.127, rimDiameter: 0.42,
        length: 0.8, width: 0.49, height: 0.8, mass: 10, wheelSpokes: 18,
        wheelLocks: true,
      }),
    promises: [
      {
        name: "the seat is as high as stated",
        read: { type: "distance", from: { at: {} }, to: { site: "seat" }, along: "y" },
        equals: 0.42,
      },
      {
        name: "the handrims lie at half the stated width",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["handrim-left"], align: { x: "max" } },
          along: "x",
        },
        equals: 0.245,
        within: 1e-9,
      },
    ],
  },
  "wheelchair-handrim-larger-than-its-wheel": {
    create: () =>
      AutoMovieArchetypeWheelchair.create({ location: { file: "src/executable/cases/wheelchairCases.ts", line: 172, column: 7 }, kind: "selfPropelled", model: "ergo3-410-7", rimDiameter: 0.65 }, 1),
    refused: true,
  },
};
