import { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import type { IArchetypeCase } from "./IArchetypeCase";
import { facingPromise } from "./internal/facingPromise";

/** A millimetre, the tolerance of a placed contact. */
const MM: number = 1e-3;

/**
 * An elevator car at ADA Table 407.4.1 for a centred door: an inside plan 80 in
 * wide, the door 54 in from the back and the front return 51 in from it.
 */
function car(seed: number): Readonly<Record<string, IArchetypeCase>> {
  return {
    [`elevator-ada-seed-${seed}`]: {
      create: () => AutoMovieArchetypeElevator.create({ location: { file: "src/executable/cases/elevatorCases.ts", line: 14, column: 21 },  mass: 750, wall: 0.05, leaf: 0.03 }, seed),
      promises: [
        {
          name: "the inside plan is 80 in wide",
          read: {
            type: "distance",
            from: { parts: ["side-right"], align: { x: "max" } },
            to: { parts: ["side-left"], align: { x: "min" } },
            along: "x",
          },
          equals: 2.03,
          within: MM,
        },
        {
          name: "the door stands 54 in from the back",
          read: {
            type: "distance",
            from: { parts: ["back"], align: { z: "max" } },
            to: { parts: ["leftDoor-leaf"], align: { z: "min" } },
            along: "z",
          },
          equals: 1.37,
          within: MM,
        },
        {
          name: "the front return stands 51 in from the back",
          read: {
            type: "distance",
            from: { parts: ["back"], align: { z: "max" } },
            to: { parts: ["return-left"], align: { z: "min" } },
            along: "z",
          },
          equals: 1.295,
          within: MM,
        },
        {
          name: "the returns leave the entrance's clear width between them",
          read: {
            type: "distance",
            from: { parts: ["return-right"], align: { x: "max" } },
            to: { parts: ["return-left"], align: { x: "min" } },
            along: "x",
          },
          equals: { read: { type: "size", site: "entrance", of: "width" } },
          within: MM,
        },
        {
          name: "the entrance's top stays under the roof",
          read: {
            type: "distance",
            from: { site: "entrance" },
            to: { parts: ["roof"], align: { y: "min" } },
            along: "y",
          },
          least: { read: { type: "size", site: "entrance", of: "height" } },
        },
        {
          name: "the two leaves meet at the middle when shut",
          read: {
            type: "distance",
            from: { parts: ["rightDoor-leaf"], align: { x: "max" } },
            to: { parts: ["leftDoor-leaf"], align: { x: "min" } },
            along: "x",
          },
          equals: 0,
          within: MM,
        },
      ],
    },
  };
}

/** The call button stands on the +X front return's landing face. */
export const elevatorCases: Readonly<Record<string, IArchetypeCase>> = {
  ...car(0),
  ...car(8),
  ...car(21),
  "elevator-call-button": {
    create: () => AutoMovieArchetypeElevator.create({ location: { file: "src/executable/cases/elevatorCases.ts", line: 92, column: 19 },  mass: 750, wall: 0.05, leaf: 0.03 }, 4),
    promises: [
      {
        name: "the call button stands outside the entrance's half width",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "call" },
          along: "x",
        },
        least: { read: { type: "size", site: "entrance", of: "width" }, times: 0.5 },
      },
      {
        name: "the call button stands inside the +X return's outer face",
        read: {
          type: "distance",
          from: { parts: ["return-left"], align: { x: "max" } },
          to: { site: "call" },
          along: "x",
        },
        most: 0,
      },
      {
        name: "the call button stands on the return's landing face",
        read: {
          type: "distance",
          from: { parts: ["return-left"], align: { z: "max" } },
          to: { site: "call" },
          along: "z",
        },
        least: -1e-9,
      },
    ],
  },
  "elevator-floor-buttons": {
    create: () => AutoMovieArchetypeElevator.create({
      location: { file: "src/executable/cases/elevatorCases.ts", line: 128, column: 19 }, mass: 750, wall: 0.05, leaf: 0.03,
      panel: { floors: 5, lowest: 0.9, pitch: 0.06, button: 0.035, travel: 0.003 },
    }, 4),
    promises: [
      facingPromise("floorButton5", "z", 180),
      {
        name: "the fifth floor's button stands four pitches above the first's",
        read: { type: "distance", from: { site: "floorButton1" }, to: { site: "floorButton5" }, along: "y" },
        equals: 0.24,
      },
    ],
  },
};
