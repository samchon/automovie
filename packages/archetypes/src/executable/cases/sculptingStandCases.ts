import { AutoMovieArchetypeSculptingStand } from "../../models/props/household/AutoMovieArchetypeSculptingStand";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";

const REFERENCE = AutoMovieArchetypeSculptingStand.REFERENCE;
const stand = (
  changes: Partial<
    Record<AutoMovieArchetypeSculptingStand.Dimension, number>
  > = {},
) =>
  AutoMovieArchetypeSculptingStand.create({
    location: {
      file: "src/executable/cases/sculptingStandCases.ts",
      line: 13,
      column: 3,
    },
    ...REFERENCE,
    ...changes,
  });

/** An author's low stand for a table top: authored sizes. */
const OWN: Partial<Record<AutoMovieArchetypeSculptingStand.Dimension, number>> =
  {
    height: 0.16,
    discDiameter: 0.22,
    discThickness: 0.018,
    columnDiameter: 0.09,
    baseDiameter: 0.2,
    baseThickness: 0.04,
    rimLength: 0.05,
    mass: 4.5,
  };

/** What a sculptor needs of the stand. */
export const sculptingStandCases: Readonly<Record<string, IArchetypeCase>> = {
  "sculpting-stand-rest": {
    create: () => stand(),
    promises: [
      MASS_PROMISE,
      facingPromise("top", "y", 0),
      {
        name: "the work stands at the stated height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
      },
    ],
  },
  "sculpting-stand-turned": {
    create: () => stand(),
    state: { turn: 90 },
    promises: [
      facingPromise("edge", "x", 0),
      {
        name: "the rim goes round the axis",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "edge" },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "discDiameter" }, times: 0.5 },
      },
    ],
  },
  "sculpting-stand-own-bench-stand": {
    create: () => stand(OWN),
    state: { turn: 180 },
    promises: [
      MASS_PROMISE,
      facingPromise("edge", "z", 180),
      {
        name: "the fingers take the author's own run of the edge",
        read: { type: "size", site: "edge", of: "length" },
        equals: { read: { type: "dimension", id: "rimLength" } },
      },
      {
        name: "the work stands at the author's own height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: 0.16,
      },
    ],
  },
  ...faultyCases(stand, {
    "sculpting-stand-narrow-disc": [
      { discDiameter: 0.04 },
      "The disc's edge lies clear of the column.",
    ],
    "sculpting-stand-without-a-column": [
      { height: 0.05 },
      "The column rises between the base and the disc.",
    ],
    "sculpting-stand-narrow-base": [{ baseDiameter: 0.04 }, "column"],
    "sculpting-stand-rim-longer-than-its-disc": [
      { rimLength: 0.4 },
      "The run for the fingers is no longer than the disc is wide.",
    ],
  }),
};
