import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import type { IArchetypeCase } from "./IArchetypeCase";

/** Doors, gates, hatches and windows: what lies clear to pass through. */
export const openingCases: Readonly<Record<string, IArchetypeCase>> = {
  "door-hinged-clear-opening": {
    create: () =>
      AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/openingCases.ts", line: 12, column: 7 },
        hardware: "lever", kind: "hinged",
        hinge: "left",
        nominalWidth: "3ft0in",
        nominalHeight: "6ft8in",
        nominalThickness: "1-3/4in",
      }, 31),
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
      AutoMovieArchetypeGate.create(
        {
          location: { file: "src/executable/cases/openingCases.ts", line: 30, column: 7 },
          ...BUILDING_INPUTS.turnstile,
        },
        1,
      ),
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
      AutoMovieArchetypeGate.create(
        {
          location: { file: "src/executable/cases/openingCases.ts", line: 56, column: 7 },
          ...BUILDING_INPUTS.speedGate,
        },
        1,
      ),
    promises: [
      {
        name: "the two wings meet in the middle of the lane",
        read: { type: "gap", from: ["wing-left"], to: ["wing-right"] },
        equals: 0,
        within: 1e-3,
      },
    ],
  },
  "hatch-curbs": {
    create: () =>
      AutoMovieArchetypeHatch.create(
        {
          location: { file: "src/executable/cases/openingCases.ts", line: 74, column: 7 },
          ...BUILDING_INPUTS.hatch,
        },
        1,
      ),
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
  "saloon-door-swings": {
    create: () =>
      AutoMovieArchetypeSaloonDoor.create(
        {
          location: { file: "src/executable/cases/openingCases.ts", line: 104, column: 7 },
          ...BUILDING_INPUTS.saloonDoor,
        },
        1,
      ),
    state: { leftLeaf: 90, rightLeaf: 90 },
    promises: [
      {
        name: "a leaf turned a quarter reaches its width into the lane",
        read: { type: "extent", parts: ["leaf-left"], along: "z" },
        equals: {
          read: { type: "size", site: "passage", of: "width" },
          times: 0.5,
        },
        within: 1e-3,
      },
    ],
  },
  "window-breaks-at-its-energy": {
    create: () =>
      AutoMovieArchetypeWindow.create(
        {
          location: { file: "src/executable/cases/openingCases.ts", line: 127, column: 7 },
          ...BUILDING_INPUTS.casement,
          fractureEnergy: 50,
        },
        1,
      ),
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
      AutoMovieArchetypeWindow.create(
        {
          location: { file: "src/executable/cases/openingCases.ts", line: 150, column: 7 },
          ...BUILDING_INPUTS.casement,
        },
        1,
      ),
    promises: [
      {
        name: "a pane with no calibration stays whole under any hit",
        read: { type: "fragments", energy: 1e6 },
        equals: 0,
      },
    ],
  },
};
