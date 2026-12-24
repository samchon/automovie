import { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { AIR_INPUTS } from "./internal/AIR_INPUTS";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * The Cessna 172S of its pilot's operating handbook: a 76 in propeller whose
 * blade tip clears the ground by 11.25 in over a 38 in blade radius.
 */
export const aircraftCases: Readonly<Record<string, IArchetypeCase>> = {
  "aircraft-cessna-172s": {
    create: () =>
      AutoMovieArchetypeAircraft.create(
        {
          location: { file: "src/executable/cases/aircraftCases.ts", line: 12, column: 7 },
          ...AIR_INPUTS.aircraft,
        },
        1,
      ),
    promises: [
      {
        name: "the rectangular wing preserves the handbook area at the type span",
        read: { type: "extent", parts: ["wing"], along: "z" },
        equals: (174 * 0.3048 ** 2) / 11,
      },
      {
        name: "the propeller hub stands 38 in and 11.25 in above the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "propeller" },
          along: "y",
        },
        equals: (38 + 11.25) * 0.0254,
      },
      {
        name: "the propeller turns about the body's length",
        read: {
          type: "angle",
          from: { site: "propeller", axis: "y" },
          to: "z",
        },
        equals: 0,
      },
    ],
  },
  "aircraft-boarding": {
    create: () =>
      AutoMovieArchetypeAircraft.create(
        {
          location: { file: "src/executable/cases/aircraftCases.ts", line: 12, column: 7 },
          ...AIR_INPUTS.aircraft,
        },
        1,
      ),
    state: { leftDoor: 70 },
    promises: [
      {
        name: "the open door leaves the way to the seat free",
        read: {
          type: "crossings",
          from: { site: "leftSeat", offset: { x: 0.6, y: 0.3, z: -0.2 } },
          to: { site: "leftSeat", offset: { y: 0.3, z: -0.2 } },
        },
        equals: 0,
      },
      {
        name: "the shut door closes the other way",
        read: {
          type: "crossings",
          from: { site: "rightSeat", offset: { x: -0.6, y: 0.3, z: -0.2 } },
          to: { site: "rightSeat", offset: { y: 0.3, z: -0.2 } },
        },
        least: 1,
      },
      {
        name: "a sitter has 0.9 m of room over the seat",
        read: {
          type: "crossings",
          from: { site: "leftSeat", offset: { y: 0.01, z: -0.2 } },
          to: { site: "leftSeat", offset: { y: 0.91, z: -0.2 } },
        },
        equals: 0,
      },
      {
        name: "the open door stands out from the side",
        read: { type: "extent", parts: ["left-door"], along: "x", end: "max" },
        least: 1.2,
      },
    ],
  },
  "aircraft-climbing-left": {
    create: () =>
      AutoMovieArchetypeAircraft.create(
        {
          location: { file: "src/executable/cases/aircraftCases.ts", line: 12, column: 7 },
          ...AIR_INPUTS.aircraft,
        },
        1,
      ),
    state: { leftColumn: 0.15, leftYoke: 90, leftPedal: 0.07, flapLever: 45 },
    promises: [
      {
        name: "the pulled yoke raises the elevator whole",
        read: { type: "travel", joint: "elevator" },
        equals: 28,
        within: 1e-9,
      },
      {
        name: "the raised elevator's edge stands over the tailplane",
        read: {
          type: "distance",
          from: { parts: ["tailplane"], align: { y: "max" } },
          to: { parts: ["left-elevator"], align: { y: "max" } },
          along: "y",
        },
        least: 0.1,
      },
      {
        name: "a left turn of the yoke raises the left aileron's edge",
        read: {
          type: "crossings",
          from: { at: { x: 4.15, y: 2.0766, z: -0.6116 } },
          to: { at: { x: 4.15, y: 2.2466, z: -0.6116 } },
        },
        least: 1,
      },
      {
        name: "it lowers the right aileron's edge",
        read: {
          type: "crossings",
          from: { at: { x: -4.15, y: 2.0166, z: -0.6116 } },
          to: { at: { x: -4.15, y: 1.8466, z: -0.6116 } },
        },
        least: 1,
      },
      {
        name: "the left pedal swings the rudder to the left",
        read: { type: "extent", parts: ["rudder"], along: "x", end: "max" },
        least: 0.07,
      },
      {
        name: "the other seat's yoke comes back with the first",
        read: { type: "travel", joint: "rightColumn" },
        equals: 0.15,
        within: 1e-9,
      },
      {
        name: "the lever lowers both flaps whole",
        read: { type: "travel", joint: "rightFlap" },
        equals: 30,
        within: 1e-9,
      },
    ],
  },
  "aircraft-specimen": {
    create: () =>
      AutoMovieArchetypeAircraft.create({
        location: { file: "src/executable/cases/aircraftCases.ts", line: 12, column: 7 },
        ...AIR_INPUTS.aircraft,
        sizes: "specimen",
        length: 7.2,
        span: 10,
        height: 2.6,
        wingArea: 15,
        mass: 600,
        fuselageWidthRatio: 0.115,
        build: {
          propeller: { diameter: 1.8, clearance: 0.27 },
          wheelbase: 1.45,
          door: { behindStrut: 0.08, width: 0.75, sill: 0.1, header: 0.12, window: 0.4, swing: 60 },
        },
      }),
    promises: [
      {
        name: "the author's wing keeps its area over its span",
        read: { type: "extent", parts: ["wing"], along: "z" },
        equals: 1.5,
        within: 1e-9,
      },
      {
        name: "the author's propeller stands at its own height",
        read: { type: "distance", from: { at: {} }, to: { site: "propeller" }, along: "y" },
        equals: 0.27 + 0.9,
        within: 1e-9,
      },
      {
        name: "the author's door is as wide as stated, less its play",
        read: { type: "extent", parts: ["left-door"], along: "z" },
        equals: 0.75 - 0.01,
        within: 1e-9,
      },
    ],
  },
  "aircraft-door-into-strut": {
    create: () =>
      AutoMovieArchetypeAircraft.create(
        {
          location: { file: "src/executable/cases/aircraftCases.ts", line: 12, column: 7 },
          ...AIR_INPUTS.aircraft,
          build: { door: { ...AutoMovieArchetypeAircraft.BUILD.door, swing: 120 } },
        },
        1,
      ),
    refused: true,
  },
  "aircraft-seat-through-cabin-back": {
    create: () =>
      AutoMovieArchetypeAircraft.create(
        {
          location: { file: "src/executable/cases/aircraftCases.ts", line: 12, column: 7 },
          ...AIR_INPUTS.aircraft,
          build: { seat: { ...AutoMovieArchetypeAircraft.BUILD.seat, depth: 0.9 } },
        },
        1,
      ),
    refused: true,
  },
  "aircraft-zero-wing-thickness": {
    create: () =>
      AutoMovieArchetypeAircraft.create(
        {
          location: { file: "src/executable/cases/aircraftCases.ts", line: 48, column: 7 },
          ...AIR_INPUTS.aircraft,
          wingThicknessRatio: 0,
        },
        1,
      ),
    refused: "Value outside Positive proportion of the specified airframe dimension.",
  },
};
