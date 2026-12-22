import { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import type { IArchetypeCase } from "./IArchetypeCase";

const REFERENCE = AutoMovieArchetypeFloorHazardPatch.REFERENCE;

const SIGN = {
  signWidth: 0.3,
  signHeight: 0.6,
  signSpread: 0.35,
  signPanel: 0.012,
  signX: 0.8,
  signZ: 0,
  signMass: 1.2,
} as const;

/** A puddle, a wet patch and the folding sign beside it. */
export const floorHazardPatchCases: Readonly<Record<string, IArchetypeCase>> = {
  "floorHazardPatch-puddle": {
    create: () =>
      AutoMovieArchetypeFloorHazardPatch.create({
        location: { file: "src/executable/cases/floorHazardPatchCases.ts", line: 20, column: 7 },
        kind: "puddle",
        ...REFERENCE.puddle,
      }),
    promises: [
      {
        name: "the water lies on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["water"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the center faces up on top of the water",
        read: { type: "angle", from: { site: "center", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "floorHazardPatch-wet-with-sign": {
    create: () =>
      AutoMovieArchetypeFloorHazardPatch.create({
        location: { file: "src/executable/cases/floorHazardPatchCases.ts", line: 47, column: 7 },
        kind: "wetFloorPatch",
        ...REFERENCE.wetFloorPatch,
        sign: SIGN,
      }),
    promises: [
      {
        name: "the sign's grip stands at its height",
        read: { type: "distance", from: { at: {} }, to: { site: "signGrip" }, along: "y" },
        equals: { read: { type: "dimension", id: "signHeight" } },
        within: 1e-9,
      },
    ],
  },
  "floorHazardPatch-no-thickness": {
    create: () =>
      AutoMovieArchetypeFloorHazardPatch.create({
        location: { file: "src/executable/cases/floorHazardPatchCases.ts", line: 64, column: 7 },
        kind: "puddle",
        ...REFERENCE.puddle,
        thickness: 0,
      }),
    refused: true,
  },
};
