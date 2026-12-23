import { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRange } from "../../models/architecture/interior/AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeWashingMachine } from "../../models/architecture/interior/AutoMovieArchetypeWashingMachine";
import { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import type { ArchetypeReading } from "./ArchetypeReading";
import { MACHINE_INPUTS } from "./internal/MACHINE_INPUTS";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const location = {
  file: "src/executable/cases/applianceCases.ts",
  line: 8,
  column: 1,
} as const;

type Distance = Extract<ArchetypeReading, { type: "distance" }>;

const atm = () =>
  AutoMovieArchetypeAtm.create({ location, mass: MACHINE_INPUTS.atm.mass }, 6);

/** One face meets another along an axis. */
function meets(
  name: string,
  from: Distance["from"],
  to: Distance["to"],
  along: "x" | "y" | "z",
): IArchetypePromise {
  return {
    name,
    read: { type: "distance", from, to, along },
    equals: 0,
    within: 1e-9,
  };
}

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
  "appliance-refrigerator-freezer": {
    create: () => AutoMovieArchetypeRefrigerator.create({ location }, 6),
    state: { freezerDoor: 90 },
    promises: [
      {
        name: "behind its door the freezer is an open room",
        read: {
          type: "distance",
          from: { parts: ["bottom"], align: { y: "max" } },
          to: { parts: ["divider"], align: { y: "min" } },
          along: "y",
        },
        least: 0.3,
      },
      meets(
        "the freezer's door reaches the divider's top",
        { parts: ["divider"], align: { y: "max" } },
        { parts: ["freezerDoor-leaf"], align: { y: "max" } },
        "y",
      ),
    ],
  },
  "appliance-refrigerator-shut": {
    create: () => AutoMovieArchetypeRefrigerator.create({ location }, 6),
    promises: ["fridge", "freezer"].map((room) =>
      meets(
        `the ${room} handle's mounts stand on its door`,
        { parts: [`${room}Door-leaf`], align: { z: "max" } },
        { parts: [`${room}Handle-mount-min`], align: { z: "min" } },
        "z",
      ),
    ),
  },
  "appliance-atm": {
    create: atm,
    promises: [
      ...["cardReader", "cash", "receipt"].map((slot) =>
        meets(
          `the ${slot} opens in a bezel on the cabinet's front`,
          { parts: ["cabinet"], align: { z: "max" } },
          { parts: [`${slot}-bezel`], align: { z: "min" } },
          "z",
        ),
      ),
      meets(
        "the keypad stands on the shelf",
        { parts: ["shelf"], align: { y: "max" } },
        { parts: ["keypad"], align: { y: "min" } },
        "y",
      ),
      meets(
        "the keypad reaches back to the cabinet's front",
        { parts: ["cabinet"], align: { z: "max" } },
        { parts: ["keypad"], align: { z: "min" } },
        "z",
      ),
      {
        name: "the card slot is NCR's 152 mm behind the shelf's front",
        read: {
          type: "distance",
          from: { parts: ["shelf"], align: { z: "max" } },
          to: { site: "cardReader" },
          along: "z",
        },
        equals: -0.152,
        within: 1e-9,
      },
    ],
  },
  "appliance-atm-key-pressed": {
    create: atm,
    state: travelEndState("key5"),
    promises: [
      travelPromise("key5"),
      {
        name: "a pressed key still stands out of the keypad",
        read: {
          type: "distance",
          from: { parts: ["keypad"], align: { z: "max" } },
          to: { site: "key5" },
          along: "z",
        },
        least: 0.001,
      },
    ],
  },
  "appliance-atm-key-past-its-stop": {
    create: atm,
    state: { key5: 0.01 },
    refused: "Coordinate outside travel on key5",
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
  "appliance-washing-machine-drum-turned": {
    create: () => AutoMovieArchetypeWashingMachine.create({ location }, 6),
    state: { drum: 382.5 },
    promises: [
      {
        name: "on its corner the turning drum stays off the tub",
        read: { type: "gap", from: ["drum", "drum-back"], to: ["tub"] },
        least: 0.004,
      },
      {
        name: "the turning drum stays off the lip",
        read: {
          type: "distance",
          from: { parts: ["drum"], align: { z: "max" } },
          to: { parts: ["lip"], align: { z: "min" } },
          along: "z",
        },
        least: 0.005,
      },
    ],
  },
  "appliance-washing-machine-drum": {
    create: () => AutoMovieArchetypeWashingMachine.create({ location }, 6),
    promises: [
      {
        name: "a load's seat lies a sheet above the drum's underside",
        read: {
          type: "distance",
          from: { parts: ["drum"], align: { y: "min" } },
          to: { site: "drumSeat" },
          along: "y",
        },
        least: 0.002,
        most: 0.003,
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
