import { AutoMovieArchetypeSpectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise }from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeSpectacles.REFERENCE;

const pair = (
  changes: Partial<
    Pick<
      AutoMovieArchetypeSpectacles.IParams,
      | "width"
      | "thickness"
      | "style"
      | "lensHeight"
      | "depth"
      | "height"
      | "bridge"
      | "templeBend"
      | "templeHeight"
      | "tipHeight"
      | "noseHeight"
      | "padHeight"
    >
  > = {},
) =>
  AutoMovieArchetypeSpectacles.create({
    ...REFERENCE,
    ...changes,
  });

/** A child's pair of an author's sizes. */
const small = {
  width: 0.12,
  height: 0.034,
  depth: 0.125,
  bridge: 0.016,
  thickness: 0.0025,
  templeBend: 0.085,
  templeHeight: 0.026,
  tipHeight: 0.006,
  noseHeight: 0.012,
  padHeight: 0.007,
} as const;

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
          from: { site: "leftTempleGrip" },
          to: { site: "leftTempleTip" },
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
      facingPromise("bridgePush", "z", 0),
      facingPromise("leftRimGrip", "x", 0),
      facingPromise("rightRimGrip", "x", 180),
      facingPromise("leftTempleGrip", "x", 0),
      facingPromise("rightTempleGrip", "x", 180),
      facingPromise("leftTempleTip", "x", 0),
      facingPromise("rightTempleTip", "x", 180),
    ],
  },
  "spectacles-left-folded": {
    create: () => pair(),
    state: { leftTemple: 90 },
    promises: [
      facingPromise("leftTempleTip", "z", 180),
      {
        name: "the folded temple passes clear of the other side's hinge",
        read: { type: "gap", from: ["leftTemple"], to: ["rightTempleEnd"] },
        least: 0.001,
      },
    ],
  },
  "spectacles-right-folded": {
    create: () => pair(),
    state: { rightTemple: 90 },
    promises: [
      facingPromise("rightTempleTip", "z", 180),
      {
        name: "the folded temple passes clear of the other side's hinge",
        read: { type: "gap", from: ["rightTemple"], to: ["leftTempleEnd"] },
        least: 0.001,
      },
    ],
  },
  "spectacles-folded": {
    create: () => pair(),
    state: { leftTemple: 90, rightTemple: 90 },
    promises: [
      {
        name: "the folded temples lie one thickness apart along the depth",
        read: {
          type: "distance",
          from: { site: "rightTempleTip" },
          to: { site: "leftTempleTip" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "thickness" } },
      },
      facingPromise("leftTempleTip", "z", 180),
      facingPromise("rightTempleTip", "z", 180),
    ],
  },
  "spectacles-hinge-past-its-stop": {
    create: () => pair(),
    state: { leftTemple: 95 },
    faults: "Coordinate outside travel on leftTemple",
  },
  "spectacles-other-hinge-past-its-stop": {
    create: () => pair(),
    state: { rightTemple: 95 },
    faults: "Coordinate outside travel on rightTemple",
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
  "spectacles-of-an-own-size": {
    create: () => pair(small),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      spanPromise("y", "padHeight", ["leftNosePad"]),
      {
        name: "the temple falls from its hinge to its tip as stated",
        read: {
          type: "distance",
          from: { site: "leftTempleGrip" },
          to: { site: "leftTempleTip" },
          along: "y",
        },
        equals: -0.02,
        within: 1e-9,
      },
      {
        name: "the nose carries the pads at the stated height",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" }, along: "y" },
        equals: { read: { type: "dimension", id: "noseHeight" } },
        within: 1e-9,
      },
    ],
  },
  "spectacles-of-an-own-size-folded": {
    create: () => pair(small),
    state: { leftTemple: 90, rightTemple: 90 },
    promises: [
      {
        name: "the folded pair is no deeper than its frame and two temples",
        read: { type: "extent", along: "z", parts: ["leftTemple", "rightTemple"] },
        equals: { read: { type: "dimension", id: "thickness" }, times: 2 },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(pair, {
    "spectacles-narrower-than-its-temples-run": [{ width: 0.1 }, "rightTempleEnd"],
    "spectacles-without-room-for-two-lenses": [{ width: 0.035 }, "A rim and a lens fit on either side of the bridge."],
    "spectacles-lenses-of-crossed-corners": [{ width: 0.039, bridge: 0.018, thickness: 0.003 }, "A rim and a lens fit on either side of the bridge."],
    "spectacles-hinged-over-the-front": [{ templeHeight: 0.045 }, "The hinge stands within the front."],
    "spectacles-bent-past-the-tip": [{ templeBend: 0.16 }, "The temple bends before its tip."],
    "spectacles-without-pads": [{ padHeight: 0 }, "A pad rests against the nose."],
    "spectacles-rims-that-fill-the-front": [{ thickness: 0.02 }, "A rim and a lens fit on either side of the bridge."],
    "spectacles-reading-lens-taller-than-the-frame": [{ style: "reading", lensHeight: 0.05 }, "The rims border the lens above and below."],
    "spectacles-reading-lens-all-corners": [{ style: "reading", lensHeight: 0.005 }, "The lens leaves room for its cut corners."],
  }),
};
