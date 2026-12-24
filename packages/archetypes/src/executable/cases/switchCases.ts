import { MOUNTED_FIXTURE_INPUTS } from "./internal/MOUNTED_FIXTURE_INPUTS";
import { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** ADA 308.2.1: an unobstructed forward reach stays between 15 and 48 in up. */
const REACH = { low: 15 * AutoMovieArchetypeUnits.INCH, high: 48 * AutoMovieArchetypeUnits.INCH } as const;

/** A switch or a call button stands on the wall within reach. */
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
      name: `the ${kind}'s plate frames its face`,
      read: { type: "extent", parts: ["plate"], along: "x" },
      equals: {
        read: { type: "extent", parts: ["face"], along: "x" },
        plus: { read: { type: "dimension", id: "margin" }, times: 2 },
      },
      within: 1e-9,
    },
  ];
}

/** A rocker with some of its measures changed. */
const rocker = (
  change: Partial<Record<AutoMovieArchetypeSwitch.AuthoredDimension, number>> = {},
) =>
  AutoMovieArchetypeSwitch.create(
    {
      location: { file: "src/executable/cases/switchCases.ts", line: 55, column: 3 },
      ...MOUNTED_FIXTURE_INPUTS.switch.rocker,
      ...change,
    },
    4,
  );

/** A call button with some of its measures changed. */
const button = (
  change: Partial<Record<AutoMovieArchetypeSwitch.AuthoredDimension, number>> = {},
) =>
  AutoMovieArchetypeSwitch.create(
    {
      location: { file: "src/executable/cases/switchCases.ts", line: 68, column: 3 },
      ...MOUNTED_FIXTURE_INPUTS.switch.button,
      ...change,
    },
    4,
  );

const TILT: number = (MOUNTED_FIXTURE_INPUTS.switch.rocker.tilt * Math.PI) / 180;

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
    promises: [
      ...mounted("button"),
      {
        name: "the button is pressed on its face's front",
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
        name: "the button presses in by its stated travel",
        read: { type: "size", site: "press", of: "travel" },
        equals: { read: { type: "dimension", id: "travel" } },
      },
      {
        name: "the button is pressed straight into the wall",
        read: { type: "angle", from: { site: "press", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "switch-button-pressed-home": {
    create: () => button(),
    state: { press: MOUNTED_FIXTURE_INPUTS.switch.button.travel },
    promises: [
      {
        name: "a fully pressed button sinks back by its travel",
        read: {
          type: "distance",
          from: { parts: ["plate"], align: { z: "max" } },
          to: { parts: ["face"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.006 - 0.002,
        within: 1e-9,
      },
      {
        name: "a fully pressed button stays off the wall",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["face"], align: { z: "min" } },
          along: "z",
        },
        least: 0,
      },
    ],
  },
  "switch-rocker-tilted": {
    create: () => rocker(),
    state: { press: MOUNTED_FIXTURE_INPUTS.switch.rocker.tilt },
    promises: [
      {
        name: "the pressed upper end goes in",
        read: {
          type: "distance",
          from: { site: "lower" },
          to: { site: "upper" },
          along: "z",
        },
        equals: -0.5 * 0.105 * Math.sin(TILT),
        within: 1e-9,
      },
      {
        name: "the pressed end stays off the wall",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["face"], align: { z: "min" } },
          along: "z",
        },
        least: 0,
      },
    ],
  },
  "switch-rocker-tilted-back": {
    create: () => rocker(),
    state: { press: -MOUNTED_FIXTURE_INPUTS.switch.rocker.tilt },
    promises: [
      {
        name: "the pressed lower end goes in",
        read: {
          type: "distance",
          from: { site: "lower" },
          to: { site: "upper" },
          along: "z",
        },
        equals: 0.5 * 0.105 * Math.sin(TILT),
        within: 1e-9,
      },
    ],
  },
  "switch-rocker-into-the-wall": {
    create: () => rocker({ tilt: 10 }),
    faults: "A pressed end stays off the wall.",
  },
  "switch-button-into-the-wall": {
    create: () => button({ travel: 0.02 }),
    faults: "A pressed button stays off the wall.",
  },
  "switch-button-below-its-plate": {
    create: () => button({ travel: 0.0035, faceDepth: 0.003 }),
    faults: "A pressed button stays proud of its plate.",
  },
  "switch-button-that-is-not-round": {
    create: () => button({ width: 0.03 }),
    faults: "A round button is as wide as it is high.",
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
    faults: "Coordinate outside travel on press",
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
    promises: [
      {
        name: "the control stands at the stated height, over any reach range",
        read: { type: "dimension", id: "height" },
        equals: 2,
        within: 1e-12,
      },
    ],
  },
};
