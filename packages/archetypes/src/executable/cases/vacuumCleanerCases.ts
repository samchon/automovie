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
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("grip", "y", 0), facingPromise("floorHead", "y", 180), facingPromise("wheelSpin", "x", 0),
      { name: "the wheels stand on the floor", read: { type: "extent", parts: ["wheelLeft", "wheelRight"], along: "y", end: "min" }, equals: 0 },
      { name: "the wheels turn clear of the head", read: { type: "gap", from: ["wheelLeft", "wheelRight"], to: ["floorHead"] }, least: 0.002 },
      { name: "the canister hangs over the head", read: { type: "gap", from: ["canister"], to: ["floorHead", "neckLeft", "neckRight"] }, least: 0.01 },
      {
        name: "the trigger waits its travel below the bar",
        read: { type: "distance", from: { parts: ["trigger"], align: { y: "max" } }, to: { site: "grip" }, along: "y" },
        equals: { read: { type: "dimension", id: "triggerTravel" }, plus: { read: { type: "dimension", id: "handleDiameter" }, times: 0.5 } },
      },
      { name: "fingers reach under the trigger", read: { type: "distance", from: { parts: ["wand"], align: { y: "max" } }, to: { parts: ["trigger"], align: { y: "min" } }, along: "y" }, least: 0.05 },
    ],
  },
  "vacuum-cleaner-trigger-pulled": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R }, 1),
    state: travelEndState("powerTrigger"),
    promises: [
      ...padPromises("powerTriggerPush", "trigger", "y", "min"),
      { name: "the pulled trigger meets the bar", read: { type: "distance", from: { parts: ["trigger"], align: { y: "max" } }, to: { site: "grip" }, along: "y" }, equals: { read: { type: "dimension", id: "handleDiameter" }, times: 0.5 } },
    ],
  },
  "vacuum-cleaner-leaning-and-triggered": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R }, 1),
    state: travelEndState({ neckHinge: "travel", powerTrigger: "travel", wheelSpin: "travel" }),
    promises: [
      RESTING_PROMISE, facingPromise("grip", "y", 70),
      { name: "the leaned canister clears the head", read: { type: "gap", from: ["canister", "canisterMount"], to: ["floorHead", "neckLeft", "neckRight"] }, least: 0.01 },
      { name: "the leaned handle stays above the floor", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, least: 0.1 },
    ],
  },
  "vacuum-cleaner-head-narrower-than-its-edges": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R, headWidth: 0.035 }, 1),
    faults: "The head's cut edges fit its width.",
  },
  "vacuum-cleaner-own-build": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R, build: { lean: 40, triggerHeight: 1.5, wheelGap: 0.3 } }, 1),
    state: travelEndState("neckHinge"),
    promises: [
      RESTING_PROMISE, facingPromise("grip", "y", 40),
      { name: "the wheels stand off the head by the stated room", read: { type: "gap", from: ["wheelLeft"], to: ["floorHead"] }, equals: 0.3 * R.wheelWidth, within: 1e-6 },
    ],
  },
  "vacuum-cleaner-neck-off-the-head": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R, headDepth: 0.05 }, 1),
    faults: "The neck stands on the floor head.",
  },
  "vacuum-cleaner-axle-above-the-head": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R, wheelDiameter: 0.15 }, 1),
    faults: "The axle runs through the head.",
  },
  "vacuum-cleaner-canister-longer-than-wand": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R, canisterHeight: 0.82 }, 1),
    faults: "The canister hangs on the wand.",
  },
  "vacuum-cleaner-loop-meets-the-floor": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R, handleReach: 0.45 }, 1),
    // The compiler's relation names the part that goes through the floor.
    faults: "handle",
  },
  "vacuum-cleaner-loop-too-short": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R, handleReach: 0.05 }, 1),
    faults: "The trigger hangs clear of the loop's lower bar.",
  },
  "vacuum-cleaner-trigger-fills-the-loop": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ ...R, triggerTravel: 0.045 }, 1),
    faults: "The trigger hangs clear of the loop's lower bar.",
  },
};
