import { BICYCLE_INPUTS } from "./internal/BICYCLE_INPUTS";
import { AutoMovieArchetypeBicycle } from "../../templates/vehicles/AutoMovieArchetypeBicycle";
import type { IArchetypeCase } from "./IArchetypeCase";
import { asPartCase } from "./internal/asPartCase";

/** A bicycle whose bars reach 0.5 m ahead of the saddle's front, level with it. */
export const bicycleCases: Readonly<Record<string, IArchetypeCase>> = {
  "bicycle-reach": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeBicycle.part({ ...BICYCLE_INPUTS, reach: 0.5, seatAngle: 73, saddleHeight: 0.7 }), { seed: 1 }),
    promises: [
      {
        name: "the grips lie the reach ahead of the saddle's front",
        read: {
          type: "distance",
          from: { site: "seat" },
          to: { site: "leftGrip" },
          along: "z",
        },
        equals: 0.5,
      },
      {
        name: "the grips are level with the saddle's top",
        read: {
          type: "distance",
          from: { site: "seat" },
          to: { site: "leftGrip" },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the chain lies in the plane of the ring the right crank turns",
        each: "chain-link-",
        read: { type: "distance", from: { parts: ["chainring"] }, to: { parts: ["$"] }, along: "x" },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "each link holds the next one, half an inch on",
        each: "chain-link-",
        read: { type: "distance", from: { parts: ["$"] }, to: { parts: ["$next"] } },
        least: 0.012,
        most: 0.0127,
      },
      {
        name: "no link passes inside of the ring's teeth",
        each: "chain-link-",
        read: { type: "distance", from: { parts: ["chainring"] }, to: { parts: ["$"] } },
        least: 0.068,
      },
      {
        // The 46th of 92 links, half the way round. Its pins lie on the round of 34 teeth.
        name: "the chain goes round that ring's rim",
        read: { type: "distance", from: { parts: ["chainring"] }, to: { parts: ["chain-link-46"] } },
        equals: 0.0684,
        within: 1e-4,
      },
    ],
  },
  "bicycle-turned": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeBicycle.part({ gears: [{ chainring: 46, sprocket: 16 }] }), { seed: 2 }),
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
      AutoMovieArchetypeBicycle.part({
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
      asPartCase("case", AutoMovieArchetypeBicycle.part({ gears: [{ chainring: 46, sprocket: 16 }], bottomBracket: 0.15 }), { seed: 2 }),
    faults: "pedal-",
  },
};
