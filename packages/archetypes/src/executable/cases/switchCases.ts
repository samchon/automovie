import { MOUNTED_FIXTURE_INPUTS } from "./internal/MOUNTED_FIXTURE_INPUTS";
import { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** ADA 308.2.1: an unobstructed forward reach stays between 15 and 48 in up. */
const REACH = { low: 15 * AutoMovieArchetypeUnits.INCH, high: 48 * AutoMovieArchetypeUnits.INCH } as const;

/** A switch or a call button stands on the wall within reach and presses in. */
function mounted(kind: AutoMovieArchetypeSwitch.Kind): IArchetypePromise[] {
  return [
    {
      name: `the ${kind}'s plate centre stands at its drawn height`,
      read: {
        type: "distance",
        from: { at: {} },
        to: { parts: ["plate"] },
        along: "y",
      },
      equals: { read: { type: "dimension", id: "height" } },
    },
    {
      name: `the ${kind} stands within the ADA forward reach`,
      read: {
        type: "distance",
        from: { at: {} },
        to: { parts: ["plate"] },
        along: "y",
      },
      least: REACH.low,
      most: REACH.high,
    },
    {
      name: `the ${kind}'s plate lies flat on the wall`,
      read: {
        type: "distance",
        from: { at: {} },
        to: { parts: ["plate"], align: { z: "min" } },
        along: "z",
      },
      equals: 0,
    },
    {
      name: `the ${kind} is pressed on its face's front`,
      read: {
        type: "distance",
        from: { parts: ["face"], align: { z: "max" } },
        to: { site: "press" },
        along: "z",
      },
      equals: 0,
      within: 1e-12,
    },
    {
      name: `the ${kind} presses in by its drawn travel`,
      read: { type: "size", site: "press", of: "travel" },
      equals: { read: { type: "dimension", id: "travel" } },
    },
    {
      name: `the ${kind} is pressed straight into the wall`,
      read: { type: "angle", from: { site: "press", axis: "y" }, to: "z" },
      equals: 0,
      within: 1e-6,
    },
  ];
}

/** A light switch and a call button on a wall. */
export const switchCases: Readonly<Record<string, IArchetypeCase>> = {
  "switch-rocker-on-wall": {
    create: () =>
      AutoMovieArchetypeSwitch.create(
        {
          location: {
            file: "src/executable/cases/switchCases.ts",
            line: 71,
            column: 7,
          },
          ...MOUNTED_FIXTURE_INPUTS.switch.rocker,
        },
        4,
      ),
    promises: mounted("rocker"),
  },
  "switch-button-on-wall": {
    create: () =>
      AutoMovieArchetypeSwitch.create(
        {
          location: {
            file: "src/executable/cases/switchCases.ts",
            line: 75,
            column: 7,
          },
          ...MOUNTED_FIXTURE_INPUTS.switch.button,
        },
        4,
      ),
    promises: mounted("button"),
  },
  "switch-rocker-pressed-home": {
    create: () =>
      AutoMovieArchetypeSwitch.create(
        {
          location: {
            file: "src/executable/cases/switchCases.ts",
            line: 79,
            column: 7,
          },
          ...MOUNTED_FIXTURE_INPUTS.switch.rocker,
          travel: 0.003,
        },
        4,
      ),
    state: { press: 0.003 },
    promises: [
      {
        name: "a fully pressed rocker's face sinks back by its travel",
        read: {
          type: "distance",
          from: { parts: ["plate"], align: { z: "max" } },
          to: { parts: ["face"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "extent", parts: ["face"], along: "z" }, plus: -0.003 },
        within: 1e-9,
      },
    ],
  },
  "switch-button-beyond-travel": {
    create: () =>
      AutoMovieArchetypeSwitch.create(
        {
          location: {
            file: "src/executable/cases/switchCases.ts",
            line: 95,
            column: 7,
          },
          ...MOUNTED_FIXTURE_INPUTS.switch.button,
          travel: 0.003,
        },
        4,
      ),
    state: { press: 0.004 },
    refused: "Coordinate outside travel on press",
  },
  "switch-rocker-out-of-reach": {
    create: () =>
      AutoMovieArchetypeSwitch.create(
        {
          location: {
            file: "src/executable/cases/switchCases.ts",
            line: 100,
            column: 7,
          },
          ...MOUNTED_FIXTURE_INPUTS.switch.rocker,
          height: 2,
        },
        4,
      ),
    refused: "operable parts within a forward reach range",
  },
};
