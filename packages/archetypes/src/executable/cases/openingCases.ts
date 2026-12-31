import { SECTIONAL_DOOR_BUILD } from "../../internal/building-openings/SECTIONAL_DOOR_BUILD";
import { GATE_BUILD } from "../../internal/building-openings/GATE_BUILD";
import { GATE_BANDS } from "../../internal/building-openings/GATE_BANDS";
import { WINDOW_BUILD } from "../../internal/building-openings/WINDOW_BUILD";
import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { AutoMovieArchetypeDoor } from "../../templates/architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeGate } from "../../templates/architecture/AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch } from "../../templates/architecture/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeSaloonDoor } from "../../templates/architecture/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeSectionalDoor } from "../../templates/architecture/AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeWindow } from "../../templates/architecture/AutoMovieArchetypeWindow";
import type { IArchetypeCase } from "./IArchetypeCase";
import { asPartCase } from "./internal/asPartCase";

/** Doors, gates, hatches and windows: what lies clear to pass through. */
export const openingCases: Readonly<Record<string, IArchetypeCase>> = {
  "door-hinged-clear-opening": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeDoor.part({
        hardware: "lever", kind: "hinged",
        hinge: "left",
        nominalWidth: "3ft0in",
        nominalHeight: "6ft8in",
        nominalThickness: "1-3/4in",
      }), { seed: 31 }),
    promises: [
      {
        name: "an opened leaf leaves 34 1/4 in clear of its 3 ft width",
        read: { type: "size", site: "aperture", of: "width" },
        equals: 0.86995,
        within: 1e-9,
      },
    ],
  },
  "gate-turnstile-lane": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeGate.part(
        {
          ...BUILDING_INPUTS.turnstile,
        }), { seed: 1 }),
    promises: [
      {
        name: "the cabinet's inner face stands half the passage from the lane's centre",
        read: {
          type: "distance",
          from: { parts: ["cabinet-right"], align: { x: "max" } },
          to: { site: "passage" },
          along: "x",
        },
        equals: {
          read: { type: "size", site: "passage", of: "width" },
          times: 0.5,
        },
        within: 1e-3,
      },
    ],
  },
  "gate-speed-wings": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeGate.part(
        {
          ...BUILDING_INPUTS.speedGate,
        }), { seed: 1 }),
    promises: [
      {
        name: "the two wings leave their authored gap in the middle of the lane",
        read: { type: "gap", from: ["wing-left"], to: ["wing-right"] },
        equals: GATE_BUILD.wing.gap,
        within: 1e-6,
      },
    ],
  },
  "gate-speed-wings-open": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeGate.part(
        {
          ...BUILDING_INPUTS.speedGate,
          lane: "615",
        }), { seed: 1 }),
    state: { leftWing: 90, rightWing: -90 },
    promises: [
      {
        name: "an open wing stands beside its cabinet and not in it",
        read: {
          type: "distance",
          from: { parts: ["wing-left"], align: { x: "max" } },
          to: { parts: ["cabinet-left"], align: { x: "min" } },
          along: "x",
        },
        // Half the post's 30 mm less half the wing's 20.
        equals: 0.005,
        within: 1e-6,
      },
      {
        name: "a positive turn swings the +X wing toward +Z",
        read: { type: "extent", parts: ["wing-left"], along: "z", end: "max" },
        least: 0.28,
      },
      {
        name: "a negative turn swings the -X wing toward -Z",
        read: { type: "extent", parts: ["wing-right"], along: "z", end: "min" },
        most: -0.28,
      },
    ],
  },
  "gate-turnstile-turned-a-third": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeGate.part(
        {
          ...BUILDING_INPUTS.turnstile,
        }), { seed: 1 }),
    state: { barrierArm: 120 },
    promises: [
      {
        name: "another arm then lies level across the lane",
        read: { type: "extent", parts: ["arm-hanging-2"], along: "y" },
        equals: GATE_BANDS.turnstile.arm!.value,
        within: 1e-3,
      },
      {
        name: "the pushed arm hangs",
        read: { type: "extent", parts: ["arm"], along: "y" },
        least: 0.2,
      },
      {
        name: "an arm that hangs stays off the cabinet",
        read: { type: "gap", from: ["arm"], to: ["cabinet-right"] },
        least: 0.02,
      },
    ],
  },
  "gate-turnstile-specimen": {
    create: () =>
      AutoMovieArchetypeGate.part({
        kind: "turnstile",
        sizes: "specimen",
        passage: 0.6,
        width: 0.25,
        height: 1.05,
        length: 0.9,
        barrier: 0.88,
        reach: 0.5,
        arm: 0.04,
        mass: 80,
        build: { hub: { reach: 0.08, radius: 0.05, turn: 360 } },
      }),
    promises: [
      {
        name: "a measured arm reaches as far as its author says",
        read: {
          type: "distance",
          from: { parts: ["cabinet-right"], align: { x: "max" } },
          to: { parts: ["arm"], align: { x: "max" } },
          along: "x",
        },
        equals: 0.5,
        within: 1e-6,
      },
      {
        name: "its lane is as wide as its author says",
        read: { type: "size", site: "passage", of: "width" },
        equals: 0.6,
        within: 1e-9,
      },
    ],
  },
  "gate-specimen-named-as-a-lane": {
    create: () =>
      AutoMovieArchetypeGate.part({
        kind: "speedGate",
        sizes: "specimen",
        lane: "615",
        passage: 0.6,
        width: 0.12,
        height: 1.05,
        length: 1.5,
        barrier: 0.9,
        wing: 0.02,
        mass: 120,
      }),
    faults: true,
  },
  "hatch-curbs": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHatch.part(
        {
          ...BUILDING_INPUTS.hatch,
        }), { seed: 1 }),
    promises: [
      {
        name: "the curbs leave 30 in clear along the hatch",
        read: { type: "gap", from: ["curb-left"], to: ["curb-right"] },
        equals: 0.762,
        within: 1e-9,
      },
      {
        name: "the curbs leave 36 in clear across the hatch",
        read: { type: "gap", from: ["curb-ladder"], to: ["curb-hinge"] },
        equals: 0.9144,
        within: 1e-9,
      },
      {
        name: "the cover rests on the curbs",
        read: { type: "gap", from: ["cover"], to: ["curb-left"] },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "hatch-of-another-size": {
    create: () =>
      AutoMovieArchetypeHatch.part({
        mass: 45,
        build: { width: 0.7, length: 0.6, curb: 0.2, swing: 90 },
      }),
    state: { hinge: 90 },
    promises: [
      {
        name: "the curbs leave the author's length clear",
        read: { type: "gap", from: ["curb-left"], to: ["curb-right"] },
        equals: 0.6,
        within: 1e-9,
      },
      {
        name: "opened square, the cover stands up from its curb by its own width",
        read: {
          type: "distance",
          from: { site: "hinge" },
          to: { parts: ["cover"], align: { y: "max" } },
          along: "y",
        },
        // The opening and the two walls of 57.15 mm.
        equals: 0.7 + 2 * 0.05715,
        within: 1e-6,
      },
    ],
  },
  "hatch-of-another-size-unweighed": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHatch.part(
        {
          build: { width: 0.7 },
        }), { seed: 1 }),
    faults: "mass",
  },
  "saloon-door-swings": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeSaloonDoor.part(
        {
          ...BUILDING_INPUTS.saloonDoor,
        }), { seed: 1 }),
    state: { leftLeaf: 90, rightLeaf: 90 },
    promises: [
      {
        name: "a leaf turned a quarter reaches its width into the lane",
        read: { type: "extent", parts: ["leaf-left"], along: "z" },
        // Less 5 mm at the jamb and half of 3 mm at the middle.
        equals: {
          read: { type: "size", site: "passage", of: "width" },
          times: 0.5,
          plus: -0.0065,
        },
        within: 1e-6,
      },
      {
        name: "the turned leaf stays off its jamb",
        read: { type: "extent", parts: ["leaf-left"], along: "x", end: "max" },
        most: {
          read: { type: "size", site: "passage", of: "width" },
          times: 0.5,
          plus: -0.004,
        },
      },
    ],
  },
  "saloon-door-specimen": {
    create: () =>
      AutoMovieArchetypeSaloonDoor.part({
        sizes: "specimen",
        opening: 1.2,
        height: 1.3,
        thickness: 0.03,
        gap: 0.35,
        mass: 18,
        build: { swing: 100 },
      }),
    promises: [
      {
        name: "the author's leaves are as tall as stated",
        read: { type: "extent", parts: ["leaf-right"], along: "y" },
        equals: 1.3,
        within: 1e-9,
      },
      {
        name: "each swings as far as stated",
        read: { type: "size", site: "rightLeaf", of: "travel" },
        equals: 100,
      },
    ],
  },
  "sectional-door-shut": {
    create: () =>
      AutoMovieArchetypeSectionalDoor.part({
        ...BUILDING_INPUTS.sectionalDoor,
        build: { panels: 5 },
      }),
    promises: [
      {
        name: "five panels cover the opening but for one joint",
        read: { type: "extent", parts: [0, 1, 2, 3, 4].map((k) => `panel-${k}`), along: "y" },
        equals: BUILDING_INPUTS.sectionalDoor.height - SECTIONAL_DOOR_BUILD.joint,
        within: 1e-9,
      },
      {
        name: "the shut door lies against the wall's inner face",
        read: { type: "extent", parts: ["panel-0"], along: "z", end: "max" },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "window-hung-raised": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeWindow.part(
        {
          ...BUILDING_INPUTS.hung,
        }), { seed: 1 }),
    state: { sash: 0.4 },
    promises: [
      {
        name: "the raised sash stays under the head",
        read: {
          type: "distance",
          from: { parts: ["sash-top"], align: { y: "max" } },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        // Half of the opening less a rail, less the travel.
        equals: (BUILDING_INPUTS.hung.height - WINDOW_BUILD.rail) / 2 - 0.4,
        within: 1e-6,
      },
      {
        name: "the raised sash lies before the fixed one",
        read: {
          type: "distance",
          from: { parts: ["fixed-sash-top"], align: { z: "max" } },
          to: { parts: ["sash-top"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "nothing stands in the opening under the raised sash",
        read: {
          type: "crossings",
          from: { at: { y: 1.1, z: -0.2 } },
          to: { at: { y: 1.1, z: 0.2 } },
        },
        most: 0,
      },
    ],
  },
  "window-hung-through-its-head": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeWindow.part(
        {
          ...BUILDING_INPUTS.hung,
          travel: 0.6,
        }), { seed: 1 }),
    faults: true,
  },
  "window-made-otherwise": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeWindow.part(
        {
          ...BUILDING_INPUTS.sliding,
          build: { rail: 0.05, depth: 0.04, pane: 0.006, wall: 0.2 },
        }), { seed: 1 }),
    state: { sash: 0.25 },
    promises: [
      {
        name: "a narrower frame gives a sash of the author's depth",
        read: { type: "extent", parts: ["sash-left"], along: "z" },
        equals: 0.04,
        within: 1e-9,
      },
      {
        name: "the slid sash stays inside its jamb",
        read: {
          type: "distance",
          from: { parts: ["jamb-right"], align: { x: "max" } },
          to: { parts: ["sash-left"], align: { x: "min" } },
          along: "x",
        },
        // Half of the opening less a rail, less the travel.
        equals: (0.9 - 0.05) / 2 - 0.25,
        within: 1e-6,
      },
    ],
  },
  "window-in-the-hole-of-a-wall": {
    create: () => {
      const { sillHeight: _, ...casement } = BUILDING_INPUTS.casement;
      return asPartCase("case", AutoMovieArchetypeWindow.part(
        {
          ...casement,
        }), { seed: 1 });
    },
    promises: [
      {
        name: "the frame stands on the hole's foot",
        read: { type: "extent", along: "y" },
        // The opening and the head of its frame.
        equals: 1.05 + WINDOW_BUILD.frame,
        within: 1e-9,
      },
      {
        name: "the handle stands halfway up the sash",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: 1.05 / 2,
        within: 1e-9,
      },
    ],
  },
  "window-breaks-at-its-energy": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeWindow.part(
        {
          ...BUILDING_INPUTS.casement,
          fractureEnergy: 50,
        }), { seed: 1 }),
    promises: [
      {
        name: "a hit under the calibrated energy breaks nothing",
        read: { type: "fragments", energy: 49 },
        equals: 0,
      },
      {
        name: "a hit at the calibrated energy breaks the pane alone",
        read: { type: "fragments", energy: 50 },
        equals: 1,
      },
    ],
  },
  "window-uncalibrated": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeWindow.part(
        {
          ...BUILDING_INPUTS.casement,
        }), { seed: 1 }),
    promises: [
      {
        name: "a pane with no calibration stays whole under any hit",
        read: { type: "fragments", energy: 1e6 },
        equals: 0,
      },
    ],
  },
};
