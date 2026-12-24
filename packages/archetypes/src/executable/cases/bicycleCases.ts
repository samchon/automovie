import { BICYCLE_INPUTS } from "./internal/BICYCLE_INPUTS";
import { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import type { IArchetypeCase } from "./IArchetypeCase";

/** A bicycle whose bars reach 0.5 m ahead of the saddle's front, level with it. */
export const bicycleCases: Readonly<Record<string, IArchetypeCase>> = {
  "bicycle-reach": {
    create: () =>
      AutoMovieArchetypeBicycle.create({ location: { file: "src/executable/cases/bicycleCases.ts", line: 9, column: 7 },  ...BICYCLE_INPUTS, reach: 0.5, seatAngle: 73, saddleHeight: 0.7 },
        1,
      ),
    promises: [
      {
        name: "the grips lie the reach ahead of the saddle's front",
        read: {
          type: "distance",
          from: { site: "saddle" },
          to: { site: "leftGrip" },
          along: "z",
        },
        equals: 0.5,
      },
      {
        name: "the grips are level with the saddle's top",
        read: {
          type: "distance",
          from: { site: "saddle" },
          to: { site: "leftGrip" },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the chain lies in the plane of the ring the right crank turns",
        read: {
          type: "distance",
          from: { parts: ["chainring"] },
          to: { parts: ["chain-upper", "chain-front"] },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        // Its links stand half their height, 4 mm, over the ring's round.
        name: "the chain goes round that ring's rim",
        read: {
          type: "distance",
          from: { parts: ["chainring"], align: { z: "max" } },
          to: { parts: ["chain-front"], align: { z: "max" } },
          along: "z",
        },
        least: 0,
        most: 0.005,
      },
      {
        name: "the run the crank pulls leaves the ring at its top",
        read: {
          type: "distance",
          from: { parts: ["chainring"] },
          to: { parts: ["chain-upper"], align: { z: "max" } },
          along: "z",
        },
        least: 0,
        most: 0.004,
      },
    ],
  },
  "bicycle-turned": {
    create: () =>
      AutoMovieArchetypeBicycle.create({ location: { file: "src/executable/cases/bicycleCases.ts", line: 43, column: 7 }, gears: [{ chainring: 46, sprocket: 16 }] }, 2),
    state: { steering: 40 },
    promises: [
      {
        name: "the handlebar's left end goes back as the fork turns left",
        read: {
          type: "distance",
          from: { site: "rightGrip" },
          to: { site: "leftGrip" },
          along: "z",
        },
        most: -0.1,
      },
      {
        name: "the turned front wheel clears the frame",
        read: { type: "gap", from: ["wheel-front"], to: ["down-tube", "chain-stay-left"] },
        least: 0.005,
      },
      {
        name: "the fork's blades run beside the turned tyre",
        read: { type: "gap", from: ["wheel-front"], to: ["fork-left", "fork-right"] },
        least: 0.005,
      },
    ],
  },
  "bicycle-of-a-childs-size": {
    create: () =>
      AutoMovieArchetypeBicycle.create({
        location: { file: "src/executable/cases/bicycleCases.ts", line: 74, column: 7 },
        gears: [{ chainring: 28, sprocket: 16 }], spokes: 20,
        wheelDiameter: 0.4, tyreWidth: 0.045, tyreDepth: 0.04, forkOffset: 0.03, headAngle: 69,
        bottomBracket: 0.2, crank: 0.115, stance: 0.17, chainstay: 0.3, frontHub: 0.09, rearHub: 0.11,
        saddleHeight: 0.38, saddleWidth: 0.15, saddleLength: 0.2, reach: 0.3, stem: 0.05,
        handlebarWidth: 0.48, mass: 7,
      }),
    promises: [
      {
        name: "each wheel stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["wheel-front"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
      {
        name: "the rear tyre clears the seat tube",
        read: { type: "gap", from: ["wheel-rear"], to: ["seat-tube"] },
        least: 0.005,
      },
    ],
  },
  "bicycle-pedals-in-the-ground": {
    create: () =>
      AutoMovieArchetypeBicycle.create({ location: { file: "src/executable/cases/bicycleCases.ts", line: 104, column: 7 }, gears: [{ chainring: 46, sprocket: 16 }], bottomBracket: 0.15 }, 2),
    refused: "The pedals pass over the ground.",
  },
};
