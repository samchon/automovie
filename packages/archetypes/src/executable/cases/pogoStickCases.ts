import { AutoMovieArchetypePogoStick } from "../../models/sport/equipment/AutoMovieArchetypePogoStick";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypePogoStick.REFERENCE;
const pogoStick = (
  changes: Partial<Record<AutoMovieArchetypePogoStick.Dimension, number>> = {},
) =>
  AutoMovieArchetypePogoStick.create({
    location: { file: "src/executable/cases/pogoStickCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a jumper needs of the pogo stick. */
export const pogoStickCases: Readonly<Record<string, IArchetypeCase>> = {
  "pogo-stick-rest": {
    create: () => pogoStick(),
    promises: [
      MASS_PROMISE,
      facingPromise("leftPedal", "y", 0),
      {
        name: "the foot stands the leg's length under the spring attachment",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "leg" }, times: -1 },
      },
      {
        name: "the crossbar stands the stem over the spring attachment",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftGrip" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "stemLength" } },
      },
      {
        name: "the rider's left hand is on +X",
        read: {
          type: "distance",
          from: { site: "rightGrip" },
          to: { site: "leftGrip" },
          along: "x",
        },
        least: 0.1,
      },
    ],
  },
  "pogo-stick-pressed": {
    create: () => pogoStick(),
    state: travelEndState("tip"),
    promises: [
      travelPromise("tip"),
      {
        name: "the foot meets the barrel when the spring is pressed home",
        read: {
          type: "distance",
          from: { parts: ["foot"], align: { y: "max" } },
          to: { parts: ["barrel"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the foot has risen by its slide",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["foot"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "leg" }, times: -1, plus: { read: { type: "dimension", id: "compression" } } },
      },
    ],
  },
  "pogo-stick-slide-too-long": {
    create: () => pogoStick({ compression: 0.3 }),
    refused: "The shaft stays inside the barrel over its whole slide.",
  },
  // A wider bore about the shaft, and hands farther in on a longer crossbar.
  "pogo-stick-own-bore-and-grip": {
    create: () => pogoStick({ barrelDiameter: 0.06, boreDiameter: 0.04, handleWidth: 0.5, gripLength: 0.12 }),
    promises: [
      {
        name: "the hands' middles stand a grip's length less than the crossbar apart",
        read: { type: "distance", from: { site: "rightGrip" }, to: { site: "leftGrip" }, along: "x" },
        equals: 0.38,
        within: 1e-9,
      },
    ],
  },
  "pogo-stick-shaft-wider-than-its-bore": {
    create: () => pogoStick({ boreDiameter: 0.029 }),
    refused: "The shaft slides inside the barrel.",
  },
  "pogo-stick-bore-through-the-barrel": {
    create: () => pogoStick({ boreDiameter: 0.051 }),
    refused: "The barrel has a wall round its bore.",
  },
  "pogo-stick-grips-longer-than-the-crossbar": {
    create: () => pogoStick({ gripLength: 0.22 }),
    refused: "Two hands take the crossbar side by side.",
  },
};
