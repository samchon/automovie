import { AutoMovieArchetypeJerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import type { IArchetypeCase } from "./IArchetypeCase";

/** One foot, metres. */
const FOOT: number = 0.3048;

const FLOOR: number = AutoMovieArchetypeRailCarriage.REFERENCE.floor;

/** Where the platform's edge stands: 75 mm off the carriage's side. */
const EDGE: number =
  AutoMovieArchetypeRailCarriage.REFERENCE.width / 2 + 0.075;

/** The road barrier and the station platform beside a rail carriage. */
export const barrierPlatformCases: Readonly<Record<string, IArchetypeCase>> = {
  "jersey-barrier-3-m": {
    create: () => AutoMovieArchetypeJerseyBarrier.create({ location: { file: "src/executable/cases/barrierPlatformCases.ts", line: 17, column: 19 }, length: 3 }, 4),
    promises: [
      {
        name: "the curb stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["curb"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the lower face rises from the curb",
        read: {
          type: "distance",
          from: { parts: ["curb"], align: { y: "max" } },
          to: { parts: ["lower"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the upper face rises from the lower",
        read: {
          type: "distance",
          from: { parts: ["lower"], align: { y: "max" } },
          to: { parts: ["upper"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the barrier ends at its stated height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["upper"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the top to stand on is at the barrier's height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the top runs the barrier's length",
        read: { type: "size", site: "top", of: "width" },
        equals: 3,
        within: 1e-9,
      },
      {
        name: "it weighs its mass per metre over its length",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "massPerMetre" }, times: 3 },
        within: 1e-6,
      },
    ],
  },
  "rail-platform-beside-the-carriage": {
    create: () =>
      AutoMovieArchetypeRailCarriage.createPlatform({
        location: {
          file: "src/executable/cases/barrierPlatformCases.ts",
          line: 89,
          column: 19,
        },
      }),
    promises: [
      {
        name: "its edge strip stands 75 mm off the carriage's side",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["platform-edge-strip"], align: { x: "min" } },
          along: "x",
        },
        equals: EDGE,
        within: 1e-9,
      },
      {
        name: "the deck reaches 11 ft from the edge",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["platform-deck"], align: { x: "max" } },
          along: "x",
        },
        equals: EDGE + 11 * FOOT,
        within: 1e-9,
      },
      {
        name: "the deck meets the edge strip",
        read: {
          type: "distance",
          from: { parts: ["platform-edge-strip"], align: { x: "max" } },
          to: { parts: ["platform-deck"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the platform is a 75 ft segment",
        read: { type: "extent", parts: ["platform-deck"], along: "z" },
        equals: 75 * FOOT,
        within: 1e-9,
      },
      {
        name: "the platform's top is level with the carriage floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["platform-deck"], align: { y: "max" } },
          along: "y",
        },
        equals: FLOOR,
        within: 1e-9,
      },
      {
        name: "the edge a passenger steps over is at the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "platformEdge" },
          along: "y",
        },
        equals: FLOOR,
        within: 1e-9,
      },
      {
        name: "the surface to stand on runs the platform's length",
        read: { type: "size", site: "platform", of: "depth" },
        equals: 75 * FOOT,
        within: 1e-9,
      },
    ],
  },
};
