import { AutoMovieArchetypeStylus } from "../../templates/props/AutoMovieArchetypeStylus";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { asPartCase } from "./internal/asPartCase";
import { padPromises } from "./internal/padPromises";
import { spanPromise } from "./internal/spanPromise";

/** What a hand and a tablet need of the stylus. */
export const stylusCases: Readonly<Record<string, IArchetypeCase>> = {
  "stylus-released": {
    create: () => asPartCase("case", AutoMovieArchetypeStylus.part({ ...AutoMovieArchetypeStylus.REFERENCE }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter"),
      spanPromise("z", "length"),
      {
        name: "the tip draws at the far end",
        read: { type: "distance", from: { at: {} }, to: { site: "tip" }, along: "z" },
        equals: { read: { type: "dimension", id: "length" } },
      },
      {
        name: "the tip faces the tablet",
        read: { type: "angle", from: { site: "tip", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the eraser faces the other way",
        read: { type: "angle", from: { site: "eraserEnd", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the eraser and the tip are the pen's length apart",
        read: { type: "distance", from: { site: "eraserEnd" }, to: { site: "tip" } },
        equals: { read: { type: "dimension", id: "length" } },
      },
      {
        name: "the side button's middle lies its setback behind the tip",
        read: { type: "distance", from: { site: "sideButton" }, to: { site: "tip" }, along: "z" },
        equals: { read: { type: "dimension", id: "buttonSetback" } },
      },
      {
        name: "the released side button stands proud of the barrel",
        read: {
          type: "distance",
          from: { parts: ["barrel"], align: { y: "max" } },
          to: { site: "sideButton" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "buttonRise" } },
      },
      {
        name: "the grasp ends at the side button, clear of it",
        read: {
          type: "distance",
          from: { parts: ["button"], align: { z: "max" } },
          to: { site: "grip", u: 0 },
          along: "z",
        },
        equals: 0,
      },
      {
        name: "the grasp starts behind the nose",
        read: {
          type: "distance",
          from: { site: "grip", u: 1 },
          to: { parts: ["nose"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
      },
    ],
  },
  "stylus-pressed": {
    create: () => asPartCase("case", AutoMovieArchetypeStylus.part({ ...AutoMovieArchetypeStylus.REFERENCE, buttonTravel: 0.00025 }), { seed: 1 }),
    state: { sideButton: 0.00025 },
    promises: [
      ...padPromises("sideButtonPush", "button", "y", "max"),
      {
        name: "the pressed side button sinks by its travel and no further",
        read: {
          type: "distance",
          from: { parts: ["button"], align: { y: "max" } },
          to: { parts: ["barrel"], align: { y: "max" } },
          along: "y",
        },
        equals: 0.00025 - AutoMovieArchetypeStylus.REFERENCE.buttonRise,
      },
      {
        name: "the grasp stays on the barrel while the button moves",
        read: { type: "distance", from: { at: {} }, to: { site: "grip" }, along: "y" },
        equals: { read: { type: "dimension", id: "diameter" }, times: 0.5 },
      },
    ],
  },
  "stylus-of-its-author": {
    create: () => asPartCase("case", AutoMovieArchetypeStylus.part({
      sizes: "specimen", length: 0.17, diameter: 0.011, kg: 0.018,
      noseLength: 0.02, eraserLength: 0.008, buttonLength: 0.03, buttonWidth: 0.004,
      buttonRise: 0.001, buttonSetback: 0.06, buttonTravel: 0.0004,
    })),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter"),
      spanPromise("z", "length"),
      {
        name: "the pen is as long as its author says",
        read: { type: "distance", from: { site: "eraserEnd" }, to: { site: "tip" } },
        equals: 0.17,
      },
    ],
  },
  "stylus-length-of-no-pen": {
    create: () => asPartCase("case", AutoMovieArchetypeStylus.part({ ...AutoMovieArchetypeStylus.REFERENCE, model: "surfacePen", length: 0.155 }), { seed: 1 }),
    faults: true,
  },
  "stylus-model-beside-own-sizes": {
    create: () => asPartCase("case", AutoMovieArchetypeStylus.part({ ...AutoMovieArchetypeStylus.REFERENCE, model: "proPen2", sizes: "specimen", length: 0.15, diameter: 0.012, kg: 0.018 }), { seed: 1 }),
    faults: true,
  },
  "stylus-button-past-its-stop": {
    create: () => asPartCase("case", AutoMovieArchetypeStylus.part({ ...AutoMovieArchetypeStylus.REFERENCE, buttonTravel: 0.00025 }), { seed: 1 }),
    state: { sideButton: 0.0005 },
    faults: true,
  },
  "stylus-button-on-the-nose": {
    create: () => asPartCase("case", AutoMovieArchetypeStylus.part({ ...AutoMovieArchetypeStylus.REFERENCE, buttonSetback: 0.02 }), { seed: 1 }),
    faults: true,
  },
  "stylus-button-on-the-eraser": {
    create: () => asPartCase("case", AutoMovieArchetypeStylus.part({ ...AutoMovieArchetypeStylus.REFERENCE, buttonSetback: 0.14 }), { seed: 1 }),
    faults: true,
  },
};
