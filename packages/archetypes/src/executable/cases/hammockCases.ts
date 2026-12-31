import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieArchetypeHammock } from "../../templates/props/AutoMovieArchetypeHammock";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
/** A short, deep hammock of an author's own, which swings less. */
const OWN = {
  span: 2.7,
  anchorHeight: 1.3,
  postDiameter: 0.11,
  bedLength: 1.7,
  bedWidth: 0.7,
  bedThickness: 0.012,
  barHeight: 0.9,
  sag: 0.42,
  barDiameter: 0.03,
  ropeDiameter: 0.012,
  swing: 35,
  mass: 30,
} as const satisfies Record<AutoMovieArchetypeHammock.Dimension, number>;

const REFERENCE = AutoMovieArchetypeHammock.REFERENCE;
const hammock = (
  changes: Partial<Record<AutoMovieArchetypeHammock.Dimension, number>> = {},
) =>
  AutoMovieArchetypeHammock.part({
    ...REFERENCE,
    ...changes,
    kg: changes.mass ?? REFERENCE.mass,
  });

/** What a sleeper needs of the hammock. */
export const hammockCases: Readonly<Record<string, IArchetypeCase>> = {
  "hammock-rest": {
    create: () => hammock(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      facingPromise("top", "y", 0),
      facingPromise("hanger", "x", 0),
      {
        name: "the swing's axis runs at the anchors' height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "hanger" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "anchorHeight" } },
      },
      {
        name: "the cloth hangs lowest its sag under its own ends",
        read: {
          type: "distance",
          from: { parts: ["cloth"], align: { y: "min" } },
          to: { parts: ["cloth"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "sag" }, times: 1, plus: { read: { type: "dimension", id: "bedThickness" } } },
      },
    ],
  },
  "hammock-swung": {
    create: () => hammock(),
    state: travelEndState("hanger"),
    promises: [
      travelPromise("hanger"),
      {
        name: "the swing leaves the axis where it was",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "hanger" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "anchorHeight" } },
      },
      {
        name: "the bed swings aside",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "z",
        },
        most: -0.1,
      },
    ],
  },
  "hammock-own-sizes": {
    create: () => hammock(OWN),
    state: travelEndState("hanger", "reverse"),
    promises: [
      travelPromise("hanger", "reverse"),
      {
        name: "the bed swings to the other side by its own angle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "z",
        },
        equals:
          (OWN.anchorHeight - OWN.barHeight + OWN.sag - OWN.bedThickness / 2) *
          AutoMovieGeometryMath.sin((OWN.swing * Math.PI) / 180),
        within: 1e-9,
      },
    ],
  },
  "hammock-on-the-ground": {
    create: () => hammock({ sag: 0.95 }),
    faults: "cloth reaches",
  },
  "hammock-longer-than-its-posts": {
    create: () => hammock({ bedLength: 3.2 }),
    faults: "The ropes run between the bars and the posts.",
  },
  "hammock-hung-from-below": {
    create: () => hammock({ anchorHeight: 0.9 }),
    faults: "The bars hang below the anchors.",
  },
  "hammock-swung-over": {
    create: () => hammock({ swing: 95 }),
    faults: "The bed hangs below its anchors all the way.",
  },
  "hammock-custom-build": {
    create: () =>
      AutoMovieArchetypeHammock.part({
        ...REFERENCE,
        kg: REFERENCE.mass,
        build: { ropes: [-0.8, 0, 0.8], cloth: 0.4 },
      }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the third rope per end meets its spreader bar",
        read: { type: "gap", from: ["leftRope3"], to: ["leftBar"] },
        most: 1e-3,
      },
    ],
  },
};
