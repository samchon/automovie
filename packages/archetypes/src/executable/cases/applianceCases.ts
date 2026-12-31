import { AutoMovieArchetypeMicrowave } from "../../templates/architecture/AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRange } from "../../templates/architecture/AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "../../templates/architecture/AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeWashingMachine } from "../../templates/architecture/AutoMovieArchetypeWashingMachine";
import { AutoMovieArchetypeVendingMachine } from "../../templates/architecture/AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypeAtm } from "../../templates/architecture/AutoMovieArchetypeAtm";
import { AutoMovieArchetypePayStation } from "../../templates/architecture/AutoMovieArchetypePayStation";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import type { ArchetypeReading } from "./ArchetypeReading";
import { MACHINE_INPUTS } from "./internal/MACHINE_INPUTS";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import { asPartCase } from "./internal/asPartCase";

type Distance = Extract<ArchetypeReading, { type: "distance" }>;

const atm = () =>
  asPartCase("case", AutoMovieArchetypeAtm.part({ mass: MACHINE_INPUTS.atm.mass }), { seed: 6 });

const payStation = () =>
  asPartCase("case", AutoMovieArchetypePayStation.part(
    { mass: MACHINE_INPUTS.payStation.mass }), { seed: 6 });

const vendingMachine = () =>
  asPartCase("case", AutoMovieArchetypeVendingMachine.part(
    { model: "Merchant 4", mass: MACHINE_INPUTS.vendingMachine.mass }), { seed: 6 });

/** A slot is open from its mouth to a depth, its site facing out of it. */
function open(slot: string, depth: number): IArchetypePromise {
  return {
    name: `the ${slot} is open ${depth} m into the machine`,
    read: {
      type: "crossings",
      from: { site: slot, offset: { y: 0.01 } },
      to: { site: slot, offset: { y: -depth } },
    },
    most: 0,
  };
}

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
  "appliance-microwave-door-open": {
    create: () => asPartCase("case", AutoMovieArchetypeMicrowave.part({}), { seed: 6 }),
    state: { door: 90 },
    promises: [
      {
        name: "opened square, the microwave's door stands out by its own width",
        read: {
          type: "distance",
          from: { site: "door" },
          to: { parts: ["door-leaf"], align: { z: "max" } },
          along: "z",
        },
        // The side's 40 mm and the cavity's 280, less the 2 mm at the panel.
        equals: 0.318,
        within: 1e-6,
      },
      {
        name: "nothing stands before the open cavity",
        read: {
          type: "crossings",
          from: { site: "inside", offset: { y: 0.09 } },
          to: { site: "inside", offset: { y: 0.09, z: 0.4 } },
        },
        most: 0,
      },
    ],
  },
  "appliance-microwave-door-beside-the-panel": {
    // Four degrees open, the leaf's inner far edge reaches farthest.
    create: () => asPartCase("case", AutoMovieArchetypeMicrowave.part({}), { seed: 6 }),
    state: { door: 4 },
    promises: [
      {
        name: "the swinging door stays off the control panel",
        read: {
          type: "distance",
          from: { parts: ["door-leaf"], align: { x: "max" } },
          to: { parts: ["panel"], align: { x: "min" } },
          along: "x",
        },
        least: 0.001,
      },
    ],
  },
  "appliance-microwave-handle-and-keys": {
    create: () => asPartCase("case", AutoMovieArchetypeMicrowave.part({}), { seed: 6 }),
    state: { key12: 0.001 },
    promises: [
      {
        name: "fingers pass between the bar and the door",
        read: { type: "gap", from: ["handle"], to: ["door-leaf"] },
        equals: AutoMovieArchetypeMicrowave.BUILD.handle.stand - AutoMovieArchetypeMicrowave.BUILD.handle.radius,
        within: 1e-6,
      },
      {
        name: "the pressed key goes in by its travel",
        read: {
          type: "distance",
          from: { parts: ["panel"], align: { z: "max" } },
          to: { parts: ["key12-cap"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.001,
        within: 1e-9,
      },
      {
        name: "neighbouring keys stand apart",
        read: { type: "gap", from: ["key1-cap"], to: ["key2-cap"] },
        equals: 0.008,
        within: 1e-9,
      },
    ],
  },
  "appliance-microwave-door-past-its-stop": {
    create: () => asPartCase("case", AutoMovieArchetypeMicrowave.part({}), { seed: 6 }),
    state: { door: 100 },
    faults: "Coordinate outside travel on door",
  },
  "appliance-microwave-specimen": {
    create: () => AutoMovieArchetypeMicrowave.part({
      sizes: "specimen",
      height: 0.3,
      width: 0.5,
      depth: 0.4,
      cavityHeight: 0.2,
      cavityWidth: 0.33,
      cavityDepth: 0.34,
      mass: 15,
      build: { door: 0.03, swing: 120 },
    }),
    state: { door: 120 },
    promises: [
      {
        name: "a measured microwave is as wide as its author says",
        read: { type: "extent", parts: ["bottom", "panel"], along: "x" },
        equals: 0.5,
        within: 1e-9,
      },
      {
        name: "the back takes what the door and the cavity leave of the depth",
        read: { type: "extent", parts: ["back"], along: "z" },
        equals: 0.03,
        within: 1e-9,
      },
      {
        name: "the door opens as far as its author says",
        read: { type: "size", site: "door", of: "travel" },
        equals: 120,
      },
    ],
  },
  "appliance-microwave-specimen-without-its-cavity": {
    create: () => AutoMovieArchetypeMicrowave.part({
      sizes: "specimen", height: 0.3, width: 0.5, depth: 0.4, mass: 15,
    }),
    faults: "The specimen has a cavityHeight.",
  },
  "appliance-refrigerator-specimen": {
    create: () => AutoMovieArchetypeRefrigerator.part({
      sizes: "specimen",
      height: 1.2,
      width: 0.55,
      depth: 0.6,
      pullHeight: 0.9,
      mass: 40,
      build: { shelves: 3, wall: 0.05, freezer: 0.25 },
    }),
    promises: [
      {
        name: "a measured fridge is as tall as its author says",
        read: { type: "extent", parts: ["side-left"], along: "y" },
        equals: 1.2,
        within: 1e-9,
      },
      {
        name: "its freezer takes a quarter of the height inside",
        read: {
          type: "distance",
          from: { parts: ["bottom"], align: { y: "max" } },
          to: { parts: ["divider"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.25 * (1.2 - 0.15),
        within: 1e-9,
      },
      {
        name: "its third shelf is the top one, under the roof",
        read: {
          type: "distance",
          from: { site: "shelf3" },
          to: { parts: ["roof"], align: { y: "min" } },
          along: "y",
        },
        least: 0.1,
        most: 0.3,
      },
    ],
  },
  "appliance-refrigerator-specimen-without-height": {
    create: () => AutoMovieArchetypeRefrigerator.part({
      sizes: "specimen", width: 0.55, depth: 0.6, pullHeight: 0.9, mass: 40,
    }),
    faults: true,
  },
  "appliance-refrigerator-door": {
    create: () => asPartCase("case", AutoMovieArchetypeRefrigerator.part({}), { seed: 6 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeRefrigerator.part({}), { seed: 6 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeRefrigerator.part({}), { seed: 6 }),
    promises: ["fridge", "freezer"].map((room) =>
      meets(
        `the ${room} handle's mounts stand on its door`,
        { parts: [`${room}Door-leaf`], align: { z: "max" } },
        { parts: [`${room}Grip-mount-min`], align: { z: "min" } },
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
          { parts: ["cabinet-front"], align: { z: "max" } },
          { parts: [`${slot}-bezel`], align: { z: "min" } },
          "z",
        ),
      ),
      // A card is 86 mm long.
      ...["cardReader", "cash", "receipt"].map((slot) => open(slot, 0.09)),
      meets(
        "the keypad stands on the shelf",
        { parts: ["shelf"], align: { y: "max" } },
        { parts: ["keypad"], align: { y: "min" } },
        "y",
      ),
      {
        name: "the No. 5 key is NCR's 786 mm up",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { site: "key5" },
          along: "y",
        },
        equals: AutoMovieArchetypeAtm.BUILD.keypad.height,
        within: 1e-9,
      },
      {
        name: "the No. 5 key is NCR's 89 mm behind the shelf's front",
        read: {
          type: "distance",
          from: { parts: ["shelf"], align: { z: "max" } },
          to: { site: "key5" },
          along: "z",
        },
        equals: -AutoMovieArchetypeAtm.BUILD.keypad.depth,
        within: 1e-9,
      },
      {
        name: "the first key lies at the far -X side of the No. 5 key",
        read: {
          type: "distance",
          from: { site: "key5" },
          to: { site: "key1" },
          along: "x",
        },
        equals: -AutoMovieArchetypeAtm.BUILD.keypad.pitch,
        within: 1e-9,
      },
      {
        name: "the whole keypad lies on the shelf",
        read: {
          type: "distance",
          from: { parts: ["keypad"], align: { z: "max" } },
          to: { parts: ["shelf"], align: { z: "max" } },
          along: "z",
        },
        least: 0,
      },
      {
        name: "the card slot is NCR's 152 mm behind the shelf's front",
        read: {
          type: "distance",
          from: { parts: ["shelf"], align: { z: "max" } },
          to: { site: "cardReader" },
          along: "z",
        },
        equals: -AutoMovieArchetypeAtm.BUILD.slots.cardReader.depth,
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
          from: { parts: ["keypad"], align: { y: "max" } },
          to: { site: "key5" },
          along: "y",
        },
        least: 0.001,
      },
    ],
  },
  "appliance-atm-specimen": {
    create: () => AutoMovieArchetypeAtm.part({
      sizes: "specimen",
      width: 0.6,
      height: 1.4,
      depth: 0.7,
      mass: 250,
      build: {
        slots: {
          cardReader: { side: 1, fromKey: 0.3, y: 1, depth: 0.15, width: 0.09, height: 0.006 },
          cash: { side: -1, fromKey: 0.16, y: 0.83, depth: 0.15, width: 0.17, height: 0.02 },
          receipt: { side: -1, fromKey: 0.33, y: 1, depth: 0.165, width: 0.065, height: 0.006 },
        },
        screen: { y: 1.2, depth: 0.2, width: 0.32, height: 0.18 },
      },
    }),
    promises: [
      {
        name: "a measured machine is as wide as its author says",
        read: { type: "extent", parts: ["cabinet", "cabinet-front"], along: "x" },
        equals: 0.6,
        within: 1e-9,
      },
      {
        name: "its receipt comes out on the -X side",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "receipt" },
          along: "x",
        },
        most: -0.2,
      },
      open("receipt", 0.09),
      {
        name: "its screen lies as deep as its author says",
        read: {
          type: "distance",
          from: { parts: ["shelf"], align: { z: "max" } },
          to: { site: "face" },
          along: "z",
        },
        equals: -0.2,
        within: 1e-9,
      },
    ],
  },
  "appliance-pay-station-controls": {
    create: payStation,
    state: travelEndState("keyOk"),
    promises: [
      travelPromise("keyOk"),
      ...["coinSlot", "cardReader", "ticket"].map((slot) => open(slot, 0.09)),
      {
        name: "a pressed button still stands out of the head",
        read: {
          type: "distance",
          from: { parts: ["head-front"], align: { z: "max" } },
          to: { site: "keyOk" },
          along: "z",
        },
        least: 0.001,
      },
    ],
  },
  "appliance-pay-station-button-past-its-stop": {
    create: payStation,
    state: { keyOk: 0.01 },
    faults: "Coordinate outside travel on keyOk",
  },
  "appliance-pay-station-specimen": {
    create: () => AutoMovieArchetypePayStation.part({
      sizes: "specimen",
      width: 0.35,
      height: 1.2,
      depth: 0.3,
      mass: 90,
      build: {
        spacer: 0.05,
        head: { width: 0.5, height: 0.3, depth: 0.34 },
        display: { x: -0.1, y: 0.08, width: 0.2, height: 0.1, recess: 0.01 },
      },
    }),
    promises: [
      {
        name: "a measured station is as tall as body, spacer and head",
        read: { type: "extent", along: "y" },
        equals: 1.55,
        within: 1e-9,
      },
      {
        name: "its display lies where its author put it",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { site: "face" },
          along: "y",
        },
        equals: 1.2 + 0.05 + 0.15 + 0.08,
        within: 1e-9,
      },
    ],
  },
  "appliance-vending-machine-flap-pushed-in": {
    create: vendingMachine,
    state: { flap: 70 },
    promises: [
      {
        name: "the flap swings into the bin and not out of the machine",
        read: {
          type: "distance",
          from: { parts: ["cabinet-front"], align: { z: "max" } },
          to: { parts: ["flap"], align: { z: "max" } },
          along: "z",
        },
        most: 0,
      },
      {
        name: "the open flap leaves a hand half the bin's opening",
        read: {
          type: "distance",
          from: { site: "bin" },
          to: { parts: ["flap"], align: { y: "min" } },
          along: "y",
        },
        least: 0.1,
      },
      {
        name: "the open flap stays before the bin's back",
        read: {
          type: "distance",
          from: { parts: ["bin-back"], align: { z: "max" } },
          to: { parts: ["flap"], align: { z: "min" } },
          along: "z",
        },
        least: 0.05,
      },
    ],
  },
  "appliance-vending-machine-flap-above-the-sill": {
    // Where the leaf's outer lower edge hangs lowest.
    create: vendingMachine,
    state: { flap: 2.9 },
    promises: [
      {
        name: "the swinging flap stays off the sill",
        read: {
          type: "distance",
          from: { site: "bin" },
          to: { parts: ["flap"], align: { y: "min" } },
          along: "y",
        },
        least: 0.002,
      },
    ],
  },
  "appliance-vending-machine-flap-pulled-out": {
    create: vendingMachine,
    state: { flap: -5 },
    faults: "Coordinate outside travel on flap",
  },
  "appliance-vending-machine-goods": {
    create: vendingMachine,
    promises: [
      meets(
        "a packet stands on its tray",
        { site: "tray2" },
        { parts: ["packet-1-2"], align: { y: "min" } },
        "y",
      ),
      {
        name: "a packet passes under the tray above",
        read: {
          type: "distance",
          from: { parts: ["packet-1-1"], align: { y: "max" } },
          to: { parts: ["tray-2"], align: { y: "min" } },
          along: "y",
        },
        least: 0.01,
      },
      {
        name: "neighbouring packets stand apart",
        read: {
          type: "distance",
          from: { parts: ["packet-1-1"], align: { x: "max" } },
          to: { parts: ["packet-2-1"], align: { x: "min" } },
          along: "x",
        },
        least: 0.005,
      },
      {
        name: "nothing lies between the top tray's front and the bin",
        read: {
          type: "crossings",
          from: { site: "bin", offset: { y: 0.01, z: 0.065 } },
          to: { site: "bin", offset: { y: 1.4, z: 0.065 } },
        },
        most: 0,
      },
      ...["noteSlot", "cardReader", "coinSlot"].map((slot) => open(slot, 0.2)),
    ],
  },
  "appliance-vending-machine-key-pressed": {
    create: vendingMachine,
    state: travelEndState("key12"),
    promises: [
      travelPromise("key12"),
      {
        name: "the last key is at the lower right of the first",
        read: {
          type: "distance",
          from: { site: "key1" },
          to: { site: "key12" },
          along: "y",
        },
        equals: -0.09,
        within: 1e-6,
      },
    ],
  },
  "appliance-vending-machine-specimen": {
    create: () => AutoMovieArchetypeVendingMachine.part({
      sizes: "specimen",
      width: 0.75,
      height: 1.7,
      depth: 0.7,
      mass: 220,
      build: {
        controls: 0.2,
        trays: { count: 4, thickness: 0.02, chute: 0.15 },
        goods: { columns: 0, width: 0.06, height: 0.14, depth: 0.04 },
      },
    }),
    promises: [
      {
        name: "a measured machine is as wide as its author says",
        read: { type: "extent", along: "x" },
        equals: 0.75,
        within: 1e-9,
      },
      {
        name: "its four trays share the height over the window's lower edge",
        read: {
          type: "distance",
          from: { site: "tray1" },
          to: { site: "tray4" },
          along: "y",
        },
        equals: 0.75 * (1.7 - 0.6 - 0.03),
        within: 1e-9,
      },
      {
        name: "its trays leave the room its author wants before them",
        read: {
          type: "distance",
          from: { parts: ["tray-1"], align: { z: "max" } },
          to: { parts: ["cabinet-front"], align: { z: "min" } },
          along: "z",
        },
        equals: 0.15,
        within: 1e-9,
      },
    ],
  },
  "appliance-atm-key-past-its-stop": {
    create: atm,
    state: { key5: 0.01 },
    faults: "Coordinate outside travel on key5",
  },
  "appliance-range-cooktop": {
    create: () => asPartCase("case", AutoMovieArchetypeRange.part({}), { seed: 6 }),
    promises: [
      ...[1, 2, 3, 4].flatMap((k: number): IArchetypePromise[] => [
        {
          name: `zone${k} lies inside the cooktop from side to side`,
          read: {
            type: "distance",
            from: { parts: ["hob"], align: { x: "min" } },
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
            to: { parts: ["hob"], align: { z: "max" } },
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
  "appliance-range-oven-open": {
    create: () => asPartCase("case", AutoMovieArchetypeRange.part({ height: 0.9 }), { seed: 6 }),
    state: { ovenDoor: 90 },
    promises: [
      {
        name: "the oven's door drops to lie as far out as it stood high",
        read: {
          type: "distance",
          from: { site: "ovenDoor" },
          to: { parts: ["oven-door"], align: { z: "max" } },
          along: "z",
        },
        // The height less plinth, fascia and the gap under the fascia.
        equals: 0.9 - AutoMovieArchetypeRange.BUILD.plinth - AutoMovieArchetypeRange.BUILD.fascia - AutoMovieArchetypeRange.BUILD.gap,
        within: 1e-6,
      },
      {
        name: "nothing stands before the open oven",
        read: {
          type: "crossings",
          from: { site: "oven", offset: { y: 0.35 } },
          to: { site: "oven", offset: { y: 0.35, z: 0.6 } },
        },
        most: 0,
      },
      {
        name: "the open door's handle stays off the floor",
        read: {
          type: "distance",
          from: { at: { y: 0 } },
          to: { parts: ["oven-handle"], align: { y: "min" } },
          along: "y",
        },
        least: 0.02,
      },
    ],
  },
  "appliance-range-oven-door-under-the-fascia": {
    // Where the leaf's inner top edge stands highest.
    create: () => asPartCase("case", AutoMovieArchetypeRange.part({}), { seed: 6 }),
    state: { ovenDoor: 4.3 },
    promises: [
      {
        name: "the dropping door stays off the fascia",
        read: {
          type: "distance",
          from: { parts: ["oven-door"], align: { y: "max" } },
          to: { parts: ["fascia"], align: { y: "min" } },
          along: "y",
        },
        least: 0.0005,
      },
    ],
  },
  "appliance-range-oven-past-its-stop": {
    create: () => asPartCase("case", AutoMovieArchetypeRange.part({}), { seed: 6 }),
    state: { ovenDoor: 95 },
    faults: "Coordinate outside travel on ovenDoor",
  },
  "appliance-range-knob-turned": {
    create: () => asPartCase("case", AutoMovieArchetypeRange.part({}), { seed: 6 }),
    state: { knob2: 90 },
    promises: [
      {
        name: "a knob turned a quarter points to its side",
        read: {
          type: "distance",
          from: { site: "knob2" },
          to: { parts: ["knob-mark-2"], align: { x: "min" } },
          along: "x",
        },
        equals: -AutoMovieArchetypeRange.BUILD.knob.radius,
        within: 1e-6,
      },
      {
        name: "the knob beside it still points up",
        read: {
          type: "distance",
          from: { site: "knob1" },
          to: { parts: ["knob-mark-1"], align: { y: "max" } },
          along: "y",
        },
        equals: AutoMovieArchetypeRange.BUILD.knob.radius,
        within: 1e-6,
      },
    ],
  },
  "appliance-range-specimen-of-two-zones": {
    create: () => AutoMovieArchetypeRange.part({
      sizes: "specimen",
      height: 0.8,
      width: 0.45,
      depth: 0.5,
      mass: 35,
      build: {
        zones: [
          { diameter: 0.18, x: 0, z: 0.25, knob: -0.2 },
          { diameter: 0.145, x: 0, z: -0.25, knob: 0.2 },
        ],
        handle: { length: 0.35, radius: 0.008, mount: 0.005, drop: 0.04, reach: 0.04 },
      },
    }),
    promises: [
      {
        name: "a narrow range is as wide as its author says",
        read: { type: "extent", parts: ["hob"], along: "x" },
        equals: 0.45,
        within: 1e-9,
      },
      {
        name: "its two zones stand half the hob's depth apart",
        read: {
          type: "distance",
          from: { site: "zone2" },
          to: { site: "zone1" },
          along: "z",
        },
        equals: 0.5 * (0.5 - 0.05),
        within: 1e-9,
      },
      {
        name: "its handle is as long as its author says",
        read: { type: "size", site: "ovenGrip", of: "length" },
        equals: 0.35,
      },
    ],
  },
  "appliance-washing-machine-dial-turned": {
    create: () => asPartCase("case", AutoMovieArchetypeWashingMachine.part({}), { seed: 6 }),
    state: { dial: -90 },
    promises: [
      {
        name: "the dial turned a quarter clockwise points to the machine's +X side",
        read: {
          type: "distance",
          from: { site: "dial" },
          to: { parts: ["dial-mark"], align: { x: "max" } },
          along: "x",
        },
        equals: 0.03,
        within: 1e-6,
      },
    ],
  },
  "appliance-washing-machine-specimen": {
    create: () => AutoMovieArchetypeWashingMachine.part({
      sizes: "specimen",
      height: 0.85,
      width: 0.6,
      depth: 0.45,
      door: 0.42,
      drumFlat: 0.19,
      drumDepth: 0.3,
      lipRadius: 0.14,
      mass: 55,
      build: { swing: 130 },
    }),
    state: { drum: 22.5, door: 130 },
    promises: [
      {
        name: "a measured machine is as deep as its author says behind its door",
        read: { type: "extent", parts: ["body-back", "tub", "lip"], along: "z" },
        equals: 0.4,
        within: 1e-9,
      },
      {
        name: "its drum is as deep as its author says",
        read: { type: "extent", parts: ["drum"], along: "z" },
        equals: 0.3,
        within: 1e-9,
      },
      {
        name: "its opening is as wide as its author says",
        read: { type: "size", site: "drumAperture", of: "width" },
        equals: 0.28,
        within: 1e-9,
      },
      {
        name: "on its corner the smaller drum stays off its tub",
        read: { type: "gap", from: ["drum", "drum-back"], to: ["tub"] },
        least: 0.004,
      },
    ],
  },
  "appliance-washing-machine-door": {
    create: () => asPartCase("case", AutoMovieArchetypeWashingMachine.part({}), { seed: 6 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeWashingMachine.part({}), { seed: 6 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeWashingMachine.part({}), { seed: 6 }),
    promises: [
      {
        name: "a load's seat lies a sheet above the drum's underside",
        read: {
          type: "distance",
          from: { parts: ["drum"], align: { y: "min" } },
          to: { site: "drumSeat" },
          along: "y",
        },
        equals: AutoMovieArchetypeWashingMachine.BUILD.sheet,
        within: 1e-6,
      },
    ],
  },
  "appliance-washing-machine-door-square": {
    create: () => asPartCase("case", AutoMovieArchetypeWashingMachine.part({}), { seed: 6 }),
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
  "appliance-washing-machine-specimen-without-height": {
    create: () => AutoMovieArchetypeWashingMachine.part({
      sizes: "specimen", width: 0.6, depth: 0.45, door: 0.42, mass: 60,
    }),
    faults: true,
  },
};
