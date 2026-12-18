import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * The Ergo 3 sheet row at a 410 mm seat: 435 deep, 485 high at the edge, 595 mm
 * wide overall, arms 220 mm up.
 */
export const wheelchairCases: Readonly<Record<string, IArchetypeCase>> = {
  "wheelchair-ergo3-410-7": {
    create: () =>
      AutoMovieArchetypeWheelchair.create({ model: "ergo3-410-7" }, 1),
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
        name: "the arms rest 220 mm over the seat's edge, a pad's half thickness more",
        read: {
          type: "distance",
          from: { site: "seat" },
          to: { site: "leftArm" },
          along: "y",
        },
        equals: 0.235,
      },
      {
        name: "the rear wheels hang 15 mm inside half the overall width",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftSpin" },
          along: "x",
        },
        equals: 0.2825,
      },
    ],
  },
};
