import { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { CONTAINER_INPUTS } from "./internal/CONTAINER_INPUTS";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";

const WHEELS = { diameter: 0.06, width: 0.04 };
const ZIP = { pullLength: 0.03 };
const BAG = CONTAINER_INPUTS.bag;

/** The pull tab stands this share of the bag's width from its middle. */
function pullAt(share: number): IArchetypePromise {
  return {
    name: `the zip's pull stands ${share} widths from the middle`,
    read: { type: "distance", from: { at: {} }, to: { site: "zipPull" }, along: "x" },
    equals: { read: { type: "dimension", id: "width" }, times: share },
  };
}

/** Each wheel turns between its fork's arms, on the pin that joins them. */
const WHEEL_FACTS: readonly IArchetypePromise[] = ["wheel-left", "wheel-right"].flatMap((wheel): IArchetypePromise[] => [
  { name: `${wheel} clears its fork`, read: { type: "gap", from: [wheel], to: [`${wheel}-arm-left`, `${wheel}-arm-right`] }, least: 0.003 },
  { name: `${wheel} clears its pin`, read: { type: "gap", from: [wheel], to: [`${wheel}-axle`] }, least: 0.001 },
  { name: `${wheel} clears the case`, read: { type: "gap", from: [wheel], to: ["body"] }, least: 0.002 },
  ...["left", "right"].map((arm): IArchetypePromise => (
    { name: `${wheel}'s ${arm} arm stands on the case's back`, read: { type: "distance", from: { parts: [`${wheel}-arm-${arm}`], align: { z: "max" } }, to: { parts: ["body"], align: { z: "min" } }, along: "z" }, equals: 0 }
  )),
  { name: `${wheel} stands on the floor`, read: { type: "extent", parts: [wheel], along: "y", end: "min" }, equals: 0 },
]);

/** What a traveller needs of a fitted suitcase, a worn backpack and a zipped tote. */
export const bagLuggageCases: Readonly<Record<string, IArchetypeCase>> = {
  "bag-luggage-suitcase-fitted": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 35, column: 19 }, ...BAG.suitcase, model: "lufthansa", pull: "pull100", hoist: true, wheels: WHEELS, zip: ZIP }),
    promises: [
      RESTING_PROMISE, ...WHEEL_FACTS, pullAt(-0.4), facingPromise("handle", "y", 0), facingPromise("sideHandle", "x", 0), facingPromise("zipPull", "y", 0),
      { name: "fingers pass behind the side handle", read: { type: "gap", from: ["side-handle"], to: ["body"] }, least: 0.049 },
      { name: "the pull tab ends on the bag's top", read: { type: "distance", from: { parts: ["zip-pull"], align: { z: "max" } }, to: { parts: ["body"], align: { z: "max" } }, along: "z" }, least: 0 },
    ],
  },
  "bag-luggage-suitcase-in-use": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 43, column: 19 }, ...BAG.suitcase, model: "lufthansa", pull: "pull100", hoist: true, wheels: WHEELS, zip: ZIP }),
    state: travelEndState({ wheelSpinLeft: "travel", wheelSpinRight: "travel", zipSlide: "travel", telescope: "travel" }),
    promises: [
      RESTING_PROMISE, ...WHEEL_FACTS, pullAt(0.4),
      { name: "the drawn bar stands at its pull height", read: { type: "distance", from: { at: {} }, to: { site: "pull" }, along: "y" }, equals: { read: { type: "dimension", id: "pullHeight" } } },
    ],
  },
  "bag-luggage-backpack-worn": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 51, column: 19 }, ...BAG.backpack, wear: { strapClearance: 0.12 } }),
    promises: [
      RESTING_PROMISE, facingPromise("wearBack", "z", 180), facingPromise("leftShoulderLoop", "z", 180), facingPromise("rightShoulderLoop", "z", 180),
      facingPromise("leftStrapOpening", "z", 180), facingPromise("rightStrapOpening", "z", 180),
      ...["left", "right"].map((side): IArchetypePromise => (
        { name: `the ${side} strap leaves its clearance before the panel`, read: { type: "gap", from: [`strap-${side}`], to: ["body"] }, equals: { read: { type: "dimension", id: "strapClearance" } } }
      )),
      ...["left", "right"].map((side): IArchetypePromise => (
        { name: `the ${side} opening runs along its strap`, read: { type: "size", site: `${side}StrapOpening`, of: "width" }, most: { read: { type: "size", site: `${side}Strap`, of: "length" } }, least: { read: { type: "dimension", id: "height" }, times: 0.7 } }
      )),
      { name: "the left strap is on the wearer's left", read: { type: "distance", from: { at: {} }, to: { site: "leftStrapOpening" }, along: "x" }, equals: { read: { type: "dimension", id: "width" }, times: -0.25 } },
      { name: "the right strap is on the wearer's right", read: { type: "distance", from: { at: {} }, to: { site: "rightStrapOpening" }, along: "x" }, equals: { read: { type: "dimension", id: "width" }, times: 0.25 } },
    ],
  },
  "bag-luggage-tote-zipped": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 55, column: 19 }, ...BAG.tote, zip: ZIP }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, pullAt(-0.35), facingPromise("zipPull", "z", 0), facingPromise("zipTrack", "z", 0),
      { name: "the pocket lies on the front wall", read: { type: "gap", from: ["zip-pocket"], to: ["wall-front"] }, equals: 0 },
      { name: "the pull hangs before the wall", read: { type: "gap", from: ["zip-pull"], to: ["wall-front"] }, least: 0.005 },
      { name: "the pull ends above the pocket's foot", read: { type: "distance", from: { parts: ["zip-pocket"], align: { y: "min" } }, to: { parts: ["zip-pull"], align: { y: "min" } }, along: "y" }, least: 0 },
    ],
  },
  "bag-luggage-tote-unzipped": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 64, column: 19 }, ...BAG.tote, zip: ZIP }),
    state: travelEndState("zipSlide"),
    promises: [pullAt(0.35)],
  },
  "bag-luggage-wheels-wider-than-case": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 69, column: 19 }, ...BAG.suitcase, model: "lufthansa", pull: "pull100", wheels: { diameter: 0.06, width: 0.2 } }),
    refused: "The two wheels stand apart under the case's back.",
  },
  "bag-luggage-pull-tab-past-the-top": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 73, column: 19 }, ...BAG.suitcase, model: "lufthansa", pull: "pull100", zip: { pullLength: 0.05 } }),
    refused: "The pull tab lies on the bag's top.",
  },
  "bag-luggage-pull-tab-below-the-pocket": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 77, column: 19 }, ...BAG.tote, zip: { pullLength: 0.12 } }),
    refused: "The pull tab hangs on the pocket.",
  },
  "bag-luggage-tote-without-walls": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 81, column: 19 }, ...BAG.tote, height: 0.01 }),
    refused: "The tote's walls rise above its bottom.",
  },
  "bag-luggage-tote-without-width": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 85, column: 19 }, ...BAG.tote, width: 0.02 }),
    refused: "The tote's side walls stand apart.",
  },
  "bag-luggage-tote-without-depth": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 89, column: 19 }, ...BAG.tote, depth: 0.02 }),
    refused: "The tote's front and back walls stand apart.",
  },
};
