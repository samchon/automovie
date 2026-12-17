import { AutoMovieArchetypeDoubleScull } from "../../vehicles/water/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayakPaddle } from "../../vehicles/water/AutoMovieArchetypeKayakPaddle";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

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
