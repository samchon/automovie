import { AutoMovieArchetypeVacuumCleaner } from "../../models/props/household/AutoMovieArchetypeVacuumCleaner";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { padPromises } from "./internal/padPromises";
import { travelEndState } from "./internal/travelEndState";

const R = AutoMovieArchetypeVacuumCleaner.REFERENCE;

/** What a cleaner needs of an upright vacuum. */
export const vacuumCleanerCases: Readonly<Record<string, IArchetypeCase>> = {
  "vacuum-cleaner-parked": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 14, column: 19 }, ...R }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("handle", "y", 0), facingPromise("floorHead", "y", 180), facingPromise("wheelSpin", "x", 0),
      { name: "the wheels stand on the floor", read: { type: "extent", parts: ["wheelLeft", "wheelRight"], along: "y", end: "min" }, equals: 0 },
      { name: "the wheels turn clear of the head", read: { type: "gap", from: ["wheelLeft", "wheelRight"], to: ["floorHead"] }, least: 0.002 },
      { name: "the canister hangs over the head", read: { type: "gap", from: ["canister"], to: ["floorHead", "neckLeft", "neckRight"] }, least: 0.01 },
      {
        name: "the trigger waits its travel below the bar",
        read: { type: "distance", from: { parts: ["trigger"], align: { y: "max" } }, to: { site: "handle" }, along: "y" },
        equals: { read: { type: "dimension", id: "triggerTravel" }, plus: { read: { type: "dimension", id: "handleDiameter" }, times: 0.5 } },
      },
      { name: "fingers reach under the trigger", read: { type: "distance", from: { parts: ["wand"], align: { y: "max" } }, to: { parts: ["trigger"], align: { y: "min" } }, along: "y" }, least: 0.05 },
    ],
  },
  "vacuum-cleaner-trigger-pulled": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 29, column: 19 }, ...R }, 1),
    state: travelEndState("powerTrigger"),
    promises: [
      ...padPromises("powerTriggerPad", "trigger", "y", "min"),
      { name: "the pulled trigger meets the bar", read: { type: "distance", from: { parts: ["trigger"], align: { y: "max" } }, to: { site: "handle" }, along: "y" }, equals: { read: { type: "dimension", id: "handleDiameter" }, times: 0.5 } },
    ],
  },
  "vacuum-cleaner-leaning-and-triggered": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 37, column: 19 }, ...R }, 1),
    state: travelEndState({ neckHinge: "travel", powerTrigger: "travel", wheelSpin: "travel" }),
    promises: [
      RESTING_PROMISE, facingPromise("handle", "y", 70),
      { name: "the leaned canister clears the head", read: { type: "gap", from: ["canister", "canisterMount"], to: ["floorHead", "neckLeft", "neckRight"] }, least: 0.01 },
      { name: "the leaned handle stays above the floor", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, least: 0.1 },
    ],
  },
  "vacuum-cleaner-head-narrower-than-tall": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 46, column: 19 }, ...R, headWidth: 0.07 }, 1),
    refused: "The floor head is wider than it is tall.",
  },
  "vacuum-cleaner-neck-off-the-head": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 50, column: 19 }, ...R, headDepth: 0.05 }, 1),
    refused: "The neck stands on the floor head.",
  },
  "vacuum-cleaner-axle-above-the-head": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 54, column: 19 }, ...R, wheelDiameter: 0.15 }, 1),
    refused: "The axle runs through the head.",
  },
  "vacuum-cleaner-canister-longer-than-wand": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 58, column: 19 }, ...R, canisterHeight: 0.82 }, 1),
    refused: "The canister hangs on the wand.",
  },
  "vacuum-cleaner-loop-meets-the-floor": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 62, column: 19 }, ...R, handleReach: 0.3 }, 1),
    refused: "The leaned handle stays above the floor.",
  },
  "vacuum-cleaner-loop-too-short": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 66, column: 19 }, ...R, handleReach: 0.1 }, 1),
    refused: "A whole hand fits along the loop's top.",
  },
  "vacuum-cleaner-trigger-fills-the-loop": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 70, column: 19 }, ...R, triggerTravel: 0.03 }, 1),
    refused: "Fingers pass under the trigger.",
  },
};
