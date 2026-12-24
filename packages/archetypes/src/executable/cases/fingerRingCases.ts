import { AutoMovieArchetypeFingerRing } from "../../models/props/equipment/AutoMovieArchetypeFingerRing";
import type { IArchetypeCase } from "./IArchetypeCase";
import { facingPromise } from "./internal/facingPromise";
import { travelPromise } from "./internal/travelPromise";

const ring = () =>
  AutoMovieArchetypeFingerRing.create({
    location: {
      file: "src/executable/cases/fingerRingCases.ts",
      line: 7,
      column: 3,
    },
    circumference: 0.058,
    wire: 0.002,
    mass: 0.005,
  });

/** What turning the finger ring promises. */
export const fingerRingCases: Readonly<Record<string, IArchetypeCase>> = {
  "fingerRing-pinches": {
    create: ring,
    promises: [
      facingPromise("bandLeft", "x", 0),
      facingPromise("bandRight", "x", 180),
      {
        name: "the side pinches stand opposite each other on the wire",
        read: {
          type: "distance",
          from: { site: "bandRight" },
          to: { site: "bandLeft" },
          along: "x",
        },
        equals: {
          read: { type: "dimension", id: "circumference" },
          times: 1 / Math.PI,
          plus: { read: { type: "dimension", id: "wire" } },
        },
      },
    ],
  },
  "fingerRing-spun": {
    create: ring,
    state: { spin: 360 },
    promises: [travelPromise("spin")],
  },
  "fingerRing-spun-past-a-turn": {
    create: ring,
    state: { spin: 400 },
    refused: "Coordinate outside travel on spin",
  },
};
