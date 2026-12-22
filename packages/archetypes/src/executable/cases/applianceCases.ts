import { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRange } from "../../models/architecture/interior/AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeWashingMachine } from "../../models/architecture/interior/AutoMovieArchetypeWashingMachine";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

const location = {
  file: "src/executable/cases/applianceCases.ts",
  line: 8,
  column: 1,
} as const;

/** The facts that make each appliance right beyond what every model keeps. */
export const applianceCases: Readonly<Record<string, IArchetypeCase>> = {
  "appliance-microwave-door-shut": {
    create: () => AutoMovieArchetypeMicrowave.create({ location }, 6),
    state: { door: 30 },
    refused: "Coordinate outside travel on door",
  },
  "appliance-refrigerator-door": {
    create: () => AutoMovieArchetypeRefrigerator.create({ location }, 6),
    state: { fridgeDoor: 90 },
    promises: [
      {
        name: "the fridge door opens the maker's 90 degrees",
        read: { type: "size", site: "fridgeDoor", of: "travel" },
        equals: 90,
      },
      {
        name: "opened 90 degrees, the fridge door swings out by its width",
        read: {
          type: "distance",
          from: { site: "fridgeDoor" },
          to: { parts: ["fridgeDoor-leaf"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-3,
      },
    ],
  },
  "appliance-range-cooktop": {
    create: () => AutoMovieArchetypeRange.create({ location }, 6),
    promises: [
      ...[1, 2, 3, 4].flatMap((k: number): IArchetypePromise[] => [
        {
          name: `zone${k} lies inside the cooktop from side to side`,
          read: {
            type: "distance",
            from: { parts: ["body"], align: { x: "min" } },
            to: { site: `zone${k}` },
            along: "x",
          },
          least: 0,
        },
        {
          name: `zone${k} lies inside the cooktop from front to back`,
          read: {
            type: "distance",
            from: { site: `zone${k}` },
            to: { parts: ["body"], align: { z: "max" } },
            along: "z",
          },
          least: 0,
        },
      ]),
      {
        name: "the oven door starts where the plinth ends",
        read: {
          type: "distance",
          from: { parts: ["plinth"], align: { y: "max" } },
          to: { parts: ["oven-door"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the oven handle stands out in front of the door",
        read: {
          type: "distance",
          from: { parts: ["oven-door"], align: { z: "max" } },
          to: { parts: ["oven-handle"], align: { z: "max" } },
          along: "z",
        },
        least: 0.01,
      },
      {
        name: "the cooking surface stands the maker's height off the floor",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
    ],
  },
  "appliance-washing-machine-door": {
    create: () => AutoMovieArchetypeWashingMachine.create({ location }, 6),
    promises: [
      {
        name: "the washing machine's door opens the maker's 160 degrees",
        read: { type: "size", site: "door", of: "travel" },
        equals: 160,
      },
      {
        name: "the door hinges on the ring's -X edge",
        read: { type: "distance", from: { at: {} }, to: { site: "door" }, along: "x" },
        equals: {
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: ["door-ring"], align: { x: "min" } },
            along: "x",
          },
        },
        within: 1e-3,
      },
    ],
  },
  "appliance-washing-machine-door-square": {
    create: () => AutoMovieArchetypeWashingMachine.create({ location }, 6),
    state: { door: 90 },
    promises: [
      {
        name: "opened square to the front, the door stands out by its own width",
        read: {
          type: "distance",
          from: { site: "door" },
          to: { parts: ["door-ring"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "extent", along: "y", parts: ["door-ring"] } },
        within: 1e-3,
      },
    ],
  },
};
