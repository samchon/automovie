import type { IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeElevator } from "../../templates/architecture/AutoMovieArchetypeElevator";
import type { IArchetypeCase } from "./IArchetypeCase";
import { asPartCase } from "./internal/asPartCase";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";

/** What rounding leaves of a stated size or a placed part, metres. */
const PLACED: number = 1e-6;

/**
 * An elevator car at ADA Table 407.4.1 for a centred door: an inside plan 80 in
 * wide, the door 54 in from the back and the front return 51 in from it.
 */
function car(seed: number): Readonly<Record<string, IArchetypeCase>> {
  return {
    [`elevator-ada-seed-${seed}`]: {
      create: () => asPartCase("case", AutoMovieArchetypeElevator.part({ mass: 750, wall: 0.05, leaf: 0.03 }), { seed }),
      promises: [
        {
          name: "the inside plan is 80 in wide",
          read: {
            type: "distance",
            from: { parts: ["side-right"], align: { x: "max" } },
            to: { parts: ["side-left"], align: { x: "min" } },
            along: "x",
          },
          equals: AutoMovieArchetypeElevator.REFERENCE.width,
          within: PLACED,
        },
        {
          name: "the door stands 54 in from the back",
          read: {
            type: "distance",
            from: { parts: ["back"], align: { z: "max" } },
            to: { parts: ["leftDoor-leaf"], align: { z: "min" } },
            along: "z",
          },
          equals: AutoMovieArchetypeElevator.REFERENCE.depth,
          within: PLACED,
        },
        {
          name: "the front return stands 51 in from the back",
          read: {
            type: "distance",
            from: { parts: ["back"], align: { z: "max" } },
            to: { parts: ["return-left"], align: { z: "min" } },
            along: "z",
          },
          equals: AutoMovieArchetypeElevator.REFERENCE.returnDepth,
          within: PLACED,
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
          within: PLACED,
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
          within: PLACED,
        },
      ],
    },
  };
}

/** A lift of the sizes and heights its author states. */
const HOME = {
  mass: 400, wall: 0.04, leaf: 0.025,
  width: 1.1, depth: 1.4, returnDepth: 1.32, door: 0.8, callHeight: 1.3,
  height: 2.05, doorHeight: 1.95,
} as const;

/** The call button stands on the landing's wall beside the +X leaf. */
export const elevatorCases: Readonly<Record<string, IArchetypeCase>> = {
  ...car(0),
  ...car(8),
  ...car(21),
  "elevator-call-button": {
    create: () => asPartCase("case", AutoMovieArchetypeElevator.part({ mass: 750, wall: 0.05, leaf: 0.03 }), { seed: 4 }),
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
        name: "the call button stands inside the +X wall's outer end",
        read: {
          type: "distance",
          from: { parts: ["landing-left"], align: { x: "max" } },
          to: { site: "call" },
          along: "x",
        },
        most: 0,
      },
      {
        name: "the call button stands out of the wall by its plate and its stroke",
        read: {
          type: "distance",
          from: { parts: ["landing-left"], align: { z: "max" } },
          to: { site: "call" },
          along: "z",
        },
        equals: 0.018,
        within: PLACED,
      },
    ],
  },
  "elevator-called-and-open": {
    create: () => asPartCase("case", AutoMovieArchetypeElevator.part({ mass: 750, wall: 0.05, leaf: 0.03 }), { seed: 4 }),
    state: { call: 0.003, leftDoor: 0.52, rightDoor: 0.52 },
    promises: [
      {
        name: "the call button goes in until it meets the wall",
        read: { type: "gap", from: ["call"], to: ["landing-left"] },
        most: PLACED,
      },
      {
        name: "the open leaf stays behind the wall that carries the call button",
        read: { type: "gap", from: ["leftDoor-leaf"], to: ["landing-left"] },
        equals: AutoMovieArchetypeElevator.REFERENCE.leafGap,
        within: PLACED,
      },
    ],
  },
  "elevator-home": {
    create: () => AutoMovieArchetypeElevator.part(HOME),
    promises: [
      {
        name: "a small car has its author's width",
        read: {
          type: "distance",
          from: { parts: ["side-right"], align: { x: "max" } },
          to: { parts: ["side-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 1.1,
        within: PLACED,
      },
      {
        name: "its roof hangs at the author's height",
        read: { type: "distance", from: { at: {} }, to: { parts: ["roof"], align: { y: "min" } }, along: "y" },
        equals: 2.05,
        within: PLACED,
      },
      {
        name: "its door is as high as the author states",
        read: { type: "size", site: "entrance", of: "height" },
        equals: 1.95,
        within: PLACED,
      },
      {
        name: "its call button stands at the author's height",
        read: { type: "distance", from: { at: {} }, to: { site: "call" }, along: "y" },
        equals: 1.3,
        within: PLACED,
      },
    ],
  },
  // Two halves that overtake each other to one side of a door that stands aside.
  "elevator-side-opening": {
    create: () => AutoMovieArchetypeElevator.part({ ...HOME, width: 1.5, aside: -0.25, leaves: [{ width: 0.5, to: "left" }, { width: 0.5, to: "left" }] }),
    state: { leftDoor: 0.4, leftDoor2: 0.8 },
    promises: [
      {
        name: "both leaves clear the door",
        read: { type: "distance", from: { site: "entrance" }, to: { parts: ["leftDoor2-leaf"], align: { x: "min" } }, along: "x" },
        equals: 0.4,
        within: PLACED,
      },
      {
        name: "the leaf behind stops where the first one does",
        read: { type: "distance", from: { parts: ["leftDoor-leaf"], align: { x: "min" } }, to: { parts: ["leftDoor2-leaf"], align: { x: "min" } }, along: "x" },
        equals: 0,
        within: PLACED,
      },
    ],
  },
  "elevator-doors-at-both-ends": {
    create: () => AutoMovieArchetypeElevator.part({ ...HOME, rear: true }),
    promises: [
      { name: "rearEntrance points 180 degrees from z through its sill", read: { type: "angle", from: { site: "rearEntrance", axis: "z" }, to: "z" }, equals: 180, within: 1e-6 },
      {
        name: "the rear door closes the car at its depth",
        read: { type: "distance", from: { parts: ["rearLeftDoor-leaf"], align: { z: "max" } }, to: { at: {} }, along: "z" },
        equals: HOME.depth,
        within: PLACED,
      },
    ],
  },
  ...faultyCases((change: Partial<AutoMovieArchetypeElevator.IPartParams>) => AutoMovieArchetypeElevator.part({ ...HOME, ...change }), {
    "elevator-door-as-high-as-its-car": [
      { height: 2, doorHeight: 2 },
      "A header closes the car over the door.",
    ],
    "elevator-door-beyond-its-return": [
      { aside: 0.2 },
      "A front return stands on each side of the door.",
    ],
    "elevator-returns-in-the-leaves-way": [
      { returnDepth: 1.38 },
      "The leaves slide in front of the front returns.",
    ],
  }),
  "elevator-floor-buttons": {
    create: () => asPartCase("case", AutoMovieArchetypeElevator.part({
      mass: 750, wall: 0.05, leaf: 0.03,
      panel: { floors: 5, lowest: 0.9, pitch: 0.06, button: 0.035, travel: 0.003 },
    }), { seed: 4 }),
    promises: [
      facingPromise("floorButton5", "z", 180),
      {
        name: "the fifth floor's button stands four pitches above the first's",
        read: { type: "distance", from: { site: "floorButton1" }, to: { site: "floorButton5" }, along: "y" },
        equals: 0.24,
      },
    ],
  },
  "elevator-landing-doors-in-their-frame": {
    create: () => {
      const model = AutoMovieArchetypeElevator.lift({ ...HOME, frame: 0.07 }).entrances.front.doors.model;
      if ("part" in model && "type" in model.part && model.part.type === "assembly")
        return AutoMovieArchetypePart.model("landing-doors", model as IAutoMoviePartUse);
      throw new Error("Expected inline landing doors declaration.");
    },
    promises: [
      {
        name: "the frame stands its author's width beyond both sides of the door",
        read: { type: "extent", along: "x" },
        equals: HOME.door + 2 * 0.07,
        within: PLACED,
      },
      {
        name: "the frame closes its author's width above the door",
        read: { type: "extent", along: "y" },
        equals: HOME.doorHeight + 0.07,
        within: PLACED,
      },
    ],
  },
  "elevator-doorway": {
    create: () => asPartCase("case", AutoMovieArchetypeElevator.part({
      mass: 750, wall: 0.05, leaf: 0.03,
      height: 2.4,
      doorHeight: 2.2,
    }), { seed: 4 }),
    promises: [
      {
        name: "the chosen doorway sets the entrance's clear height",
        read: { type: "size", site: "entrance", of: "height" },
        equals: 2.2,
        within: PLACED,
      },
    ],
  },
};
