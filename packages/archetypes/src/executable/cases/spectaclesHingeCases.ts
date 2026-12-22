import { AutoMovieArchetypeSpectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

/** What folding spectacle temples and their sites promise. */
export const spectaclesHingeCases: Readonly<Record<string, IArchetypeCase>> = {
  "spectacles-open": {
    create: () => AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/cases/spectaclesHingeCases.ts", line: 9, column: 19 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      {
        name: "the temples run back its depth from the front",
        read: { type: "distance", from: { at: {} }, to: { parts: ["leftTemple", "rightTemple"], align: { z: "min" } }, along: "z" },
        equals: { read: { type: "dimension", id: "depth" }, times: -1 },
      },
      {
        name: "the nose pads stand behind the front",
        read: { type: "distance", from: { at: {} }, to: { parts: ["leftNosePad", "rightNosePad"] }, along: "z" },
        equals: { read: { type: "dimension", id: "thickness" }, times: -0.5 },
      },
      {
        name: "the bridge faces forward",
        read: { type: "angle", from: { site: "bridge", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the left rim faces left",
        read: { type: "angle", from: { site: "rimLeft", axis: "y" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the right rim faces right",
        read: { type: "angle", from: { site: "rimRight", axis: "y" }, to: "x" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the left temple grip faces left",
        read: { type: "angle", from: { site: "templeLeft", axis: "y" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the right temple grip faces right",
        read: { type: "angle", from: { site: "templeRight", axis: "y" }, to: "x" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the left temple tip faces left at rest",
        read: { type: "angle", from: { site: "templeTipLeft", axis: "y" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the right temple tip faces right at rest",
        read: { type: "angle", from: { site: "templeTipRight", axis: "y" }, to: "x" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "spectacles-left-folded": {
    create: () => AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/cases/spectaclesHingeCases.ts", line: 64, column: 19 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
    state: { leftHinge: 90 },
    promises: [
      {
        name: "the left temple tip faces back at the end of its fold",
        read: { type: "angle", from: { site: "templeTipLeft", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "spectacles-right-folded": {
    create: () => AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/cases/spectaclesHingeCases.ts", line: 76, column: 19 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
    state: { rightHinge: 90 },
    promises: [
      {
        name: "the right temple tip faces back at the end of its fold",
        read: { type: "angle", from: { site: "templeTipRight", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "spectacles-folded": {
    create: () => AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/cases/spectaclesHingeCases.ts", line: 88, column: 19 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
    state: { leftHinge: 90, rightHinge: 90 },
    promises: [
      {
        name: "the folded temples lie one temple thickness apart along the depth",
        read: { type: "distance", from: { site: "templeTipRight" }, to: { site: "templeTipLeft" }, along: "z" },
        equals: { read: { type: "dimension", id: "thickness" } },
      },
      {
        name: "both temple tips face back when folded",
        read: { type: "angle", from: { site: "templeTipLeft", axis: "y" }, to: { site: "templeTipRight", axis: "y" } },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "spectacles-hinge-past-its-stop": {
    create: () => AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/cases/spectaclesHingeCases.ts", line: 105, column: 19 }, ...AutoMovieArchetypeSpectacles.REFERENCE }, 1),
    state: { leftHinge: 95 },
    refused: true,
  },
  "spectacles-narrower-than-two-lenses": {
    create: () => AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/cases/spectaclesHingeCases.ts", line: 110, column: 19 }, ...AutoMovieArchetypeSpectacles.REFERENCE, width: 0.1 }, 1),
    refused: true,
  },
  "spectacles-reading": {
    create: () => AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/cases/spectaclesHingeCases.ts", line: 115, column: 19 }, ...AutoMovieArchetypeSpectacles.REFERENCE, style: "reading", ...AutoMovieArchetypeSpectacles.READING_REFERENCE }, 1),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      {
        name: "the reading lenses are shorter than the front",
        read: { type: "extent", along: "y", parts: ["lensLeft", "lensRight"] },
        equals: { read: { type: "dimension", id: "lensHeight" } },
      },
      {
        name: "the reading rims still span the front height",
        read: { type: "extent", along: "y", parts: ["leftRim", "rightRim"] },
        equals: { read: { type: "dimension", id: "height" } },
      },
    ],
  },
  "spectacles-reading-lens-taller-than-the-frame": {
    create: () => AutoMovieArchetypeSpectacles.create({ location: { file: "src/executable/cases/spectaclesHingeCases.ts", line: 131, column: 19 }, ...AutoMovieArchetypeSpectacles.REFERENCE, style: "reading", lensHeight: 0.05 }, 1),
    refused: true,
  },
};
