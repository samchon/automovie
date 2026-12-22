import { AutoMovieArchetypeSpectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeSpectacles.REFERENCE;

const pair = (
  changes: Partial<
    Pick<
      AutoMovieArchetypeSpectacles.IParams,
      "width" | "style" | "lensHeight"
    >
  > = {},
) =>
  AutoMovieArchetypeSpectacles.create({
    location: {
      file: "src/executable/cases/spectaclesHingeCases.ts",
      line: 17,
      column: 3,
    },
    ...REFERENCE,
    ...changes,
  });

/** What folding spectacle temples and their sites promise. */
export const spectaclesHingeCases: Readonly<Record<string, IArchetypeCase>> = {
  "spectacles-open": {
    create: () => pair(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      {
        name: "the temples run back its depth from the front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftTemple", "rightTemple"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "depth" }, times: -1 },
      },
      {
        name: "the temple tip bends down behind the ear",
        read: {
          type: "distance",
          from: { site: "templeLeft" },
          to: { site: "templeTipLeft" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" }, times: -0.4 },
      },
      {
        name: "the nose pads stand behind the front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftNosePad", "rightNosePad"] },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "thickness" }, times: -0.5 },
      },
      facingPromise("bridge", "z", 0),
      facingPromise("rimLeft", "x", 0),
      facingPromise("rimRight", "x", 180),
      facingPromise("templeLeft", "x", 0),
      facingPromise("templeRight", "x", 180),
      facingPromise("templeTipLeft", "x", 0),
      facingPromise("templeTipRight", "x", 180),
    ],
  },
  "spectacles-left-folded": {
    create: () => pair(),
    state: { leftHinge: 90 },
    promises: [
      facingPromise("templeTipLeft", "z", 180),
      {
        name: "the folded temple passes clear of the other side's hinge",
        read: { type: "gap", from: ["leftTemple"], to: ["rightTempleEnd"] },
        least: 0.001,
      },
    ],
  },
  "spectacles-right-folded": {
    create: () => pair(),
    state: { rightHinge: 90 },
    promises: [
      facingPromise("templeTipRight", "z", 180),
      {
        name: "the folded temple passes clear of the other side's hinge",
        read: { type: "gap", from: ["rightTemple"], to: ["leftTempleEnd"] },
        least: 0.001,
      },
    ],
  },
  "spectacles-folded": {
    create: () => pair(),
    state: { leftHinge: 90, rightHinge: 90 },
    promises: [
      {
        name: "the folded temples lie one thickness apart along the depth",
        read: {
          type: "distance",
          from: { site: "templeTipRight" },
          to: { site: "templeTipLeft" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "thickness" } },
      },
      facingPromise("templeTipLeft", "z", 180),
      facingPromise("templeTipRight", "z", 180),
    ],
  },
  "spectacles-hinge-past-its-stop": {
    create: () => pair(),
    state: { leftHinge: 95 },
    refused: true,
  },
  "spectacles-narrower-than-two-lenses": {
    create: () => pair({ width: 0.1 }),
    refused: true,
  },
  "spectacles-reading": {
    create: () =>
      pair({
        style: "reading",
        ...AutoMovieArchetypeSpectacles.READING_REFERENCE,
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      spanPromise("y", "lensHeight", ["lensLeft", "lensRight"]),
      spanPromise("y", "height", ["leftRim", "rightRim"]),
    ],
  },
  "spectacles-reading-lens-taller-than-the-frame": {
    create: () => pair({ style: "reading", lensHeight: 0.05 }),
    refused: true,
  },
};
