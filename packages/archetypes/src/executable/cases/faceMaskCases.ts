import { AutoMovieArchetypeFaceMask } from "../../models/props/equipment/AutoMovieArchetypeFaceMask";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";

const mask = (
  kind: AutoMovieArchetypeFaceMask.Kind,
  changes: Partial<Record<AutoMovieArchetypeFaceMask.AuthoredDimension, number>> = {},
) =>
  AutoMovieArchetypeFaceMask.create({
    location: { file: "src/executable/cases/faceMaskCases.ts", line: 14, column: 3 },
    kind,
    ...AutoMovieArchetypeFaceMask.REFERENCE[kind],
    ...changes,
  });

/** What a mask of any kind owes the face behind it. */
const WORN: readonly IArchetypePromise[] = [
  RESTING_PROMISE,
  MASS_PROMISE,
  {
    name: "the mask is open toward the face",
    read: {
      type: "crossings",
      from: { site: "wear", offset: { y: 0.01 } },
      to: { site: "wear", offset: { y: -0.01 } },
    },
    most: 0,
  },
  facingPromise("wear", "z", 180),
  facingPromise("earLoopLeft", "x", 0),
  facingPromise("earLoopRight", "x", 180),
  {
    name: "both ear loops reach back from the mask",
    read: {
      type: "distance",
      from: { at: {} },
      to: { site: "earLoopLeft" },
      along: "z",
    },
    equals: { read: { type: "dimension", id: "loopReach" }, times: -1 },
  },
];

/** What the face masks promise. */
export const faceMaskCases: Readonly<Record<string, IArchetypeCase>> = {
  "faceMask-pleatedSurgical": {
    create: () => mask("pleatedSurgical"),
    promises: [...WORN, spanPromise("x", "width", ["shell"])],
  },
  "faceMask-cloth": {
    create: () => mask("cloth"),
    promises: [...WORN, spanPromise("y", "height", ["shell"])],
  },
  "faceMask-respirator": {
    create: () => mask("respirator"),
    promises: [...WORN, spanPromise("z", "depth", ["shell"])],
  },
  ...refusalCases((change: Partial<Record<AutoMovieArchetypeFaceMask.AuthoredDimension, number>>) => mask("cloth", change), {
    "faceMask-without-mass": [{ mass: 0 }, "A weighed mask."],
    "faceMask-flat-on-the-face": [{ depth: 0.001 }, "The front stands farther than the cloth is thick."],
  }),
};
