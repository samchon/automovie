import { AutoMovieArchetypeTarget } from "../../templates/sport/field/AutoMovieArchetypeTarget";
import type { IArchetypeCase } from "./IArchetypeCase";
import { pairedPartCases } from "./internal/pairedPartCases";

/** The numbered board as mounted, from its back to its scoring plane. */
export const targetCases: Readonly<Record<string, IArchetypeCase>> = pairedPartCases(
  "target-part-dartboard",
  () => AutoMovieArchetypeTarget.part({ kind: "dartboard" }),
  {
    promises: [
      {
        name: "the bull is 1.73 m above the floor",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "y" },
        equals: 1.73,
      },
      {
        name: "the scoring face lies behind the number wire",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "z" },
        equals: 0.0381,
      },
    ],
  },
);
