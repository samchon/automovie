import { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

const IN: number = 0.0254;

/** A site stands this far from the model's origin along `x` or `z`. */
function stands(
  name: string,
  site: string,
  along: "x" | "z",
  equals: number,
): IArchetypePromise {
  return {
    name,
    read: {
      type: "distance",
      from: { at: {} },
      to: { site },
      along,
    },
    equals,
    within: 1e-9,
  };
}

/** The paddle and sculls whose sites the deleted tests placed by measure. */
export const paddleCases: Readonly<Record<string, IArchetypeCase>> = {
  "kayak-paddle-2.4-m": {
    create: () => AutoMovieArchetypeKayakPaddle.create({ length: 2.4 }, 1),
    promises: [
      {
        name: "a blade tip ends the 2.4 m paddle at each end",
        read: {
          type: "distance",
          from: { site: "rightTip" },
          to: { site: "leftTip" },
          along: "x",
        },
        equals: 2.4,
        within: 1e-3,
      },
      stands("the left hand holds 0.27 m from the middle", "leftGrip", "x", 0.27),
      stands(
        "the right hand holds 0.27 m from the middle on the other side",
        "rightGrip",
        "x",
        -0.27,
      ),
    ],
  },
  "canoe-paddle-56-in": {
    create: () => AutoMovieArchetypeCanoePaddle.create(),
    promises: [
      stands("the blade tip ends the 56 in paddle", "bladeTip", "x", -28 * IN),
      {
        name: "the blade tip faces away from the shaft",
        read: {
          type: "angle",
          from: { site: "bladeTip", axis: "y" },
          to: "x",
        },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the blade tip is 0.66 of its 8.2 in blade wide",
        read: { type: "size", site: "bladeTip", of: "width" },
        equals: 0.66 * 8.2 * IN,
        within: 1e-9,
      },
      stands(
        "the lower hand holds 0.24 m above the 19 in blade's shoulder",
        "shaftGrip",
        "x",
        -28 * IN + 19 * IN + 0.24,
      ),
      stands("the T-grip crosses the top", "topGrip", "x", 28 * IN - 0.017),
      {
        name: "the T-grip's thumb side lies across the shaft",
        read: {
          type: "angle",
          from: { site: "topGrip", axis: "x" },
          to: "z",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the T-grip is 0.11 m across",
        read: { type: "size", site: "topGrip", of: "length" },
        equals: 0.11,
        within: 1e-9,
      },
    ],
  },
  "double-scull-fixed-shell": {
    create: () => AutoMovieArchetypeDoubleScull.create({}),
    promises: [
      stands("the bow seat is 0.83 m ahead of amidships", "bowSlide", "z", 0.83),
      stands(
        "the stroke seat is 0.96 m behind amidships",
        "strokeSlide",
        "z",
        -0.96,
      ),
    ],
  },
};
