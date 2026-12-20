import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * The Ergo 3 sheet row at a 410 mm seat: 435 deep, 485 high at the edge, 595 mm
 * wide overall, arms 220 mm up.
 */
export const wheelchairCases: Readonly<Record<string, IArchetypeCase>> = {
  "wheelchair-ergo3-410-7": {
    create: () =>
      AutoMovieArchetypeWheelchair.create({ location: { file: "src/executable/cases/wheelchairCases.ts", line: 11, column: 7 },  model: "ergo3-410-7" }, 1),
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
        name: "the forearm rests on top of the arm bar; the bar's thickness is a construction estimate no source states",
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
        name: "the rear wheels' outer faces lie at half the 595 mm overall width",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["wheel-left"], align: { x: "max" } },
          along: "x",
        },
        equals: 0.595 / 2,
        within: 1e-9,
      },
      {
        name: "each rear wheel spins about its own middle; the wheel's thickness is a construction estimate no source states",
        read: {
          type: "distance",
          from: { parts: ["wheel-left"], align: { x: "center" } },
          to: { site: "leftSpin" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
};
