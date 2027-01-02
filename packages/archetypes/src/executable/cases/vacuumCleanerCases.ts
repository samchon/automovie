import { AutoMovieArchetypeVacuumCleaner } from "../../templates/props/household/AutoMovieArchetypeVacuumCleaner";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { jointEnd } from "./internal/jointEnd";
import { padPromises } from "./internal/padPromises";
import { travelEndState } from "./internal/travelEndState";
import { asPartCase } from "./internal/asPartCase";

const { mass, ...sizes } = AutoMovieArchetypeVacuumCleaner.REFERENCE;
const R = { ...sizes, kg: mass };

/** What a cleaner needs of an upright vacuum. */
export const vacuumCleanerCases: Readonly<Record<string, IArchetypeCase>> = {
  "vacuum-cleaner-parked": {
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("grip", "y", 0), facingPromise("floorHead", "y", 180),
      ...(["x", "y", "z"] as const).map((along) => ({
        name: `the wheel centers share the lateral axle (${along})`,
        read: { type: "distance" as const, from: { parts: ["rightWheel"] }, to: { parts: ["leftWheel"] }, along },
        equals: along === "x" ? 0.336 : 0,
        within: 1e-9,
      })),
      { name: "the cleaner weighs the authored five kilograms", read: { type: "mass" }, equals: 5 },
      { name: "the wheels stand on the floor", read: { type: "extent", parts: ["leftWheel", "rightWheel"], along: "y", end: "min" }, equals: 0 },
      { name: "the wheels turn clear of the head", read: { type: "gap", from: ["leftWheel", "rightWheel"], to: ["floorHead"] }, least: 0.002 },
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
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R }), { seed: 1 }),
    state: travelEndState("wand:trigger"),
    promises: [
      ...padPromises("powerTriggerPush", "trigger", "y", "min"),
      { name: "the pulled trigger meets the bar", read: { type: "distance", from: { parts: ["trigger"], align: { y: "max" } }, to: { site: "grip" }, along: "y" }, equals: { read: { type: "dimension", id: "handleDiameter" }, times: 0.5 } },
    ],
  },
  "vacuum-cleaner-leaning-and-triggered": {
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R }), { seed: 1 }),
    state: (reader) => ({
      neckHinge: jointEnd(reader, "neckHinge", "travel"),
      "wand:trigger": jointEnd(reader, "wand:trigger", "travel"),
      wheelSpin: 360,
    }),
    promises: [
      RESTING_PROMISE, facingPromise("grip", "y", 70),
      { name: "the leaned canister clears the head", read: { type: "gap", from: ["canister", "canisterMount"], to: ["floorHead", "neckLeft", "neckRight"] }, least: 0.01 },
      { name: "the leaned handle stays above the floor", read: { type: "extent", parts: ["uprightFront", "uprightBack", "crossTop", "crossCrown"], along: "y", end: "min" }, least: 0.1 },
    ],
  },
  "vacuum-cleaner-head-narrower-than-its-edges": {
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R, headWidth: 0.035 }), { seed: 1 }),
    faults: "The head's cut edges fit its width.",
  },
  "vacuum-cleaner-own-build": {
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R, build: { lean: 40, triggerHeight: 1.5, wheelGap: 0.3 } }), { seed: 1 }),
    state: travelEndState("neckHinge"),
    promises: [
      RESTING_PROMISE, facingPromise("grip", "y", 40),
      { name: "the wheels stand off the head by the stated room", read: { type: "gap", from: ["leftWheel"], to: ["floorHead"] }, equals: 0.3 * R.wheelWidth, within: 1e-6 },
    ],
  },
  "vacuum-cleaner-neck-off-the-head": {
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R, headDepth: 0.05 }), { seed: 1 }),
    faults: "The neck stands on the floor head.",
  },
  "vacuum-cleaner-axle-above-the-head": {
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R, wheelDiameter: 0.15 }), { seed: 1 }),
    faults: "The axle runs through the head.",
  },
  "vacuum-cleaner-canister-longer-than-wand": {
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R, canisterHeight: 0.82 }), { seed: 1 }),
    faults: "The canister hangs on the wand.",
  },
  "vacuum-cleaner-loop-meets-the-floor": {
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R, handleReach: 0.45 }), { seed: 1 }),
    // The compiler's relation names the part that goes through the floor.
    faults: "handle",
  },
  "vacuum-cleaner-loop-too-short": {
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R, handleReach: 0.05 }), { seed: 1 }),
    faults: "trigger",
  },
  "vacuum-cleaner-trigger-fills-the-loop": {
    create: () => asPartCase("case", AutoMovieArchetypeVacuumCleaner.part({ ...R, triggerTravel: 0.045 }), { seed: 1 }),
    faults: "trigger",
  },
};
