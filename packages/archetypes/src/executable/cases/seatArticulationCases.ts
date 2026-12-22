import { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import type { IArchetypeCase } from "./IArchetypeCase";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { siteOnTop } from "./internal/siteOnTop";
import { siteSpans } from "./internal/siteSpans";

/** The office chair's swivel, recline, and the sofa and armchair corner contacts. */
export const seatArticulationCases: Readonly<Record<string, IArchetypeCase>> = {
  "seat-office-rest": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location: { file: "src/executable/cases/seatArticulationCases.ts", line: 12, column: 7 }, kind: "office", ...FURNITURE_INPUTS.seat.office },
        31,
      ),
    promises: [
      RESTING_PROMISE,
      {
        name: "the swivel turns about the vertical axis through the column",
        read: { type: "angle", from: { site: "swivel", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the recline turns about the horizontal axis at the seat's rear",
        read: { type: "angle", from: { site: "recline", axis: "y" }, to: "y" },
        equals: 90,
        within: 1e-6,
      },
      {
        name: "the swivel turns a half-turn each way",
        read: { type: "size", site: "swivel", of: "travel" },
        equals: 180,
        within: 1e-9,
      },
      {
        name: "the recline leans 25 degrees backward at most",
        read: { type: "size", site: "recline", of: "travel" },
        equals: 25,
        within: 1e-9,
      },
      {
        name: "the upright back faces forward",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "seat-office-swivel": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location: { file: "src/executable/cases/seatArticulationCases.ts", line: 52, column: 7 }, kind: "office", ...FURNITURE_INPUTS.seat.office, seatWidth: 0.48, backHeight: 0.45 },
        31,
      ),
    state: { swivel: 90 },
    promises: [
      {
        name: "the swivel reaches its quarter turn",
        read: { type: "travel", joint: "swivel" },
        equals: 90,
        within: 1e-9,
      },
      {
        name: "a quarter swivel turns the sitter's front toward +X",
        read: { type: "angle", from: { site: "seat", axis: "z" }, to: "z" },
        equals: 90,
        within: 1e-6,
      },
      {
        name: "a quarter swivel turns the back's face toward +X",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "z" },
        equals: 90,
        within: 1e-6,
      },
      {
        name: "the seat keeps its height through the swivel",
        read: { type: "distance", from: { at: {} }, to: { site: "seat" }, along: "y" },
        equals: { read: { type: "dimension", id: "seatHeight" } },
        within: 1e-9,
      },
    ],
  },
  "seat-office-recline-end": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location: { file: "src/executable/cases/seatArticulationCases.ts", line: 86, column: 7 }, kind: "office", ...FURNITURE_INPUTS.seat.office, backHeight: 0.45 },
        31,
      ),
    state: { recline: 25 },
    promises: [
      {
        name: "the recline reaches its 25 degree stop",
        read: { type: "travel", joint: "recline" },
        equals: 25,
        within: 1e-9,
      },
      {
        name: "at its stop the back's face tilts 25 degrees up from +Z",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "z" },
        equals: 25,
        within: 1e-6,
      },
      {
        name: "at its stop the back leans backward 25 degrees from upright",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "y" },
        equals: 65,
        within: 1e-6,
      },
      {
        name: "the reclined back site moves toward -Z from the hinge",
        read: { type: "distance", from: { parts: ["seat"], align: { y: "max", z: "min" } }, to: { site: "back" }, along: "z" },
        most: -0.01,
        within: 1e-9,
      },
      {
        name: "the reclined grip moves toward -Z from the hinge",
        read: { type: "distance", from: { parts: ["seat"], align: { y: "max", z: "min" } }, to: { site: "grip" }, along: "z" },
        most: -0.01,
        within: 1e-9,
      },
    ],
  },
  "seat-office-swivel-recline": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location: { file: "src/executable/cases/seatArticulationCases.ts", line: 126, column: 7 }, kind: "office", ...FURNITURE_INPUTS.seat.office, backHeight: 0.45 },
        31,
      ),
    state: { swivel: 90, recline: 25 },
    promises: [
      {
        name: "the swivel stays at its quarter turn under the recline",
        read: { type: "travel", joint: "swivel" },
        equals: 90,
        within: 1e-9,
      },
      {
        name: "the recline turns with the swivel",
        read: { type: "travel", joint: "recline" },
        equals: 25,
        within: 1e-9,
      },
      {
        name: "the combined back's face faces +X and tilts 25 degrees up",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "x" },
        equals: 25,
        within: 1e-6,
      },
      {
        name: "the combined back's face has no component along +Z",
        read: { type: "angle", from: { site: "back", axis: "y" }, to: "z" },
        equals: 90,
        within: 1e-6,
      },
    ],
  },
  "seat-office-recline-past-stop": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location: { file: "src/executable/cases/seatArticulationCases.ts", line: 160, column: 7 }, kind: "office", ...FURNITURE_INPUTS.seat.office },
        31,
      ),
    state: { recline: 26 },
    refused: true,
  },
  "seat-dining-plain": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location: { file: "src/executable/cases/seatArticulationCases.ts", line: 169, column: 7 }, kind: "dining", ...FURNITURE_INPUTS.seat.dining },
        31,
      ),
    promises: [
      RESTING_PROMISE,
      {
        name: "the dining chair's seat is level and one place wide",
        read: { type: "size", site: "seat", of: "width" },
        equals: { read: { type: "dimension", id: "seatWidth" } },
        within: 1e-9,
      },
    ],
  },
  "seat-sofa-corners": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location: { file: "src/executable/cases/seatArticulationCases.ts", line: 185, column: 7 }, kind: "sofa", ...FURNITURE_INPUTS.seat.sofa },
        31,
      ),
    promises: [
      RESTING_PROMISE,
      {
        name: "the left corner seat stands one seat depth out of the rear-left corner",
        read: { type: "distance", from: { site: "leftCornerSeat" }, to: { parts: ["seat"], align: { x: "max", y: "max", z: "min" } } },
        equals: { read: { type: "dimension", id: "seatDepth" } },
        within: 1e-9,
      },
      {
        name: "the right corner seat stands one seat depth out of the rear-right corner",
        read: { type: "distance", from: { site: "rightCornerSeat" }, to: { parts: ["seat"], align: { x: "min", y: "max", z: "min" } } },
        equals: { read: { type: "dimension", id: "seatDepth" } },
        within: 1e-9,
      },
      {
        name: "the left corner seat faces diagonally out of its corner",
        read: { type: "angle", from: { site: "leftCornerSeat", axis: "z" }, to: "z" },
        equals: 45,
        within: 1e-6,
      },
      {
        name: "the right corner seat faces diagonally out of its corner",
        read: { type: "angle", from: { site: "rightCornerSeat", axis: "z" }, to: "z" },
        equals: 45,
        within: 1e-6,
      },
      {
        name: "the left corner seat faces straight up",
        read: { type: "angle", from: { site: "leftCornerSeat", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the right corner seat faces straight up",
        read: { type: "angle", from: { site: "rightCornerSeat", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the back-top drape faces straight up",
        read: { type: "angle", from: { site: "backTopDrape", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      siteOnTop("backTopDrape", "back"),
      ...siteSpans("backTopDrape", "back"),
    ],
  },
  "seat-armchair-corners": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location: { file: "src/executable/cases/seatArticulationCases.ts", line: 239, column: 7 }, kind: "armchair", ...FURNITURE_INPUTS.seat.armchair },
        31,
      ),
    promises: [
      RESTING_PROMISE,
      {
        name: "the armchair's left corner seat stands one seat depth out of the rear-left corner",
        read: { type: "distance", from: { site: "leftCornerSeat" }, to: { parts: ["seat"], align: { x: "max", y: "max", z: "min" } } },
        equals: { read: { type: "dimension", id: "seatDepth" } },
        within: 1e-9,
      },
      {
        name: "the armchair's right corner seat stands one seat depth out of the rear-right corner",
        read: { type: "distance", from: { site: "rightCornerSeat" }, to: { parts: ["seat"], align: { x: "min", y: "max", z: "min" } } },
        equals: { read: { type: "dimension", id: "seatDepth" } },
        within: 1e-9,
      },
      {
        name: "the armchair's back-top drape faces straight up",
        read: { type: "angle", from: { site: "backTopDrape", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      siteOnTop("backTopDrape", "back"),
    ],
  },
};
