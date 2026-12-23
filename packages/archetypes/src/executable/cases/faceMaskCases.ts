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
  {
    name: "the nose wire lies on the shell",
    each: "noseWire",
    read: { type: "gap", from: ["$"], to: ["shell"] },
    most: 1e-4,
  },
  ...["loopLeft-1", "loopLeft-3", "loopRight-1", "loopRight-3"].map((cord) => ({
    name: `${cord} is fast to the shell`,
    read: { type: "gap" as const, from: [cord], to: ["shell"] },
    most: 1e-4,
  })),
  facingPromise("noseBridge", "z", 0),
  facingPromise("wear", "z", 180),
  facingPromise("earLoopLeft", "x", 0),
  facingPromise("earLoopRight", "x", 180),
  ...(["earLoopLeft", "earLoopRight"] as const).map((site) => ({
    name: `the ${site} reaches back from the mask`,
    read: {
      type: "distance" as const,
      from: { at: {} },
      to: { site },
      along: "z" as const,
    },
    equals: { read: { type: "dimension" as const, id: "loopReach" }, times: -1 },
  })),
];

/** What the face masks promise. */
export const faceMaskCases: Readonly<Record<string, IArchetypeCase>> = {
  "faceMask-pleatedSurgical": {
    create: () => mask("pleatedSurgical"),
    promises: [
      ...WORN,
      spanPromise("x", "width", ["shell"]),
      {
        name: "every pleat lies on the shell",
        each: "pleat",
        read: { type: "gap", from: ["$"], to: ["shell"] },
        most: 1e-4,
      },
    ],
  },
  "faceMask-cloth": {
    create: () => mask("cloth"),
    promises: [...WORN, spanPromise("y", "height", ["shell"])],
  },
  "faceMask-respirator": {
    create: () => mask("respirator"),
    promises: [...WORN, spanPromise("z", "depth", ["shell"])],
  },
  "faceMask-pleatedSurgical-small": {
    create: () => mask("pleatedSurgical", { width: 0.14, height: 0.08, depth: 0.02 }),
    promises: [...WORN, spanPromise("x", "width", ["shell"])],
  },
  "faceMask-cloth-small": {
    create: () => mask("cloth", { width: 0.15, height: 0.1, depth: 0.03 }),
    promises: [...WORN, spanPromise("y", "height", ["shell"])],
  },
  "faceMask-respirator-small": {
    create: () => mask("respirator", { width: 0.11, height: 0.12, depth: 0.04 }),
    promises: [...WORN, spanPromise("z", "depth", ["shell"])],
  },
  ...refusalCases((change: Partial<Record<AutoMovieArchetypeFaceMask.AuthoredDimension, number>>) => mask("cloth", change), {
    "faceMask-without-mass": [{ mass: 0 }, "A weighed mask."],
    "faceMask-flat-on-the-face": [{ depth: 0.001 }, "The front stands farther than the cloth is thick."],
  }),
};
