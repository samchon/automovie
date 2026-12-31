import { AutoMovieArchetypeBag } from "../../templates/props/AutoMovieArchetypeBag";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { CONTAINER_INPUTS } from "./internal/CONTAINER_INPUTS";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { faultyCases } from "./internal/faultyCases";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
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
  { name: `${wheel} clears the case`, read: { type: "gap", from: [wheel], to: ["body", "back"] }, least: 0.002 },
  ...["left", "right"].map((arm): IArchetypePromise => (
    { name: `${wheel}'s ${arm} arm stands on the case's back`, read: { type: "distance", from: { parts: [`${wheel}-arm-${arm}`], align: { z: "max" } }, to: { parts: ["body"], align: { z: "min" } }, along: "z" }, equals: 0 }
  )),
  { name: `${wheel} stands on the floor`, read: { type: "extent", parts: [wheel], along: "y", end: "min" }, equals: 0 },
]);

/** A closed bag with its lid at the end of its travel shows its floor or back. */
function opened(
  create: IArchetypeCase["create"],
  sight: { from: { x?: number; y?: number; z?: number }; to: { x?: number; y?: number; z?: number } },
): IArchetypeCase {
  return {
    create,
    state: travelEndState("lid"),
    promises: [
      { name: "nothing stands before the open hollow", read: { type: "crossings", from: { at: sight.from }, to: { at: sight.to } }, equals: 0 },
    ],
  };
}

/** A bag no kind names: a box under a top flap with a shoulder strap on it. */
const satchel = (change: { handleDrop?: number; pullHeight?: number } = {}) =>
  AutoMovieArchetypeBag.part({
    form: { ...AutoMovieArchetypeBag.FORMS.duffel, name: "satchel", shoulderStrap: true },
    build: AutoMovieArchetypeBag.BUILDS.duffel,
    width: 0.38, height: 0.28, depth: 0.12, strapDrop: 0.5,
    handleDiameter: 0.02, handleClearance: 0.05, kg: 1.1,
    ...change,
  });

/** What a traveller needs of a fitted suitcase, a worn backpack and a zipped tote. */
export const bagLuggageCases: Readonly<Record<string, IArchetypeCase>> = {
  "bag-luggage-suitcase-fitted": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.suitcase, kg: BAG.suitcase.mass, model: "lufthansa", pull: "pull100", hoist: true, wheels: WHEELS, zip: ZIP }),
    promises: [
      RESTING_PROMISE, ...WHEEL_FACTS, pullAt(-0.4), facingPromise("grip", "y", 0), facingPromise("supportGrip", "x", 0), facingPromise("zipPull", "y", 0),
      { name: "fingers pass behind the side handle", read: { type: "gap", from: ["side-handle"], to: ["body"] }, least: 0.049 },
      { name: "the pull tab ends on the bag's top", read: { type: "distance", from: { parts: ["zip-pull"], align: { z: "max" } }, to: { parts: ["lid"], align: { z: "max" } }, along: "z" }, least: 0 },
    ],
  },
  "bag-luggage-suitcase-opened": opened(
    () => AutoMovieArchetypeBag.part({ ...BAG.suitcase, kg: BAG.suitcase.mass, model: "lufthansa", pull: "pull100", hoist: true, wheels: WHEELS }),
    { from: { y: 0.275, z: 0.6 }, to: { y: 0.275, z: -0.1 } },
  ),
  "bag-luggage-backpack-opened": opened(
    () => AutoMovieArchetypeBag.part({ ...BAG.backpack, kg: BAG.backpack.mass }),
    { from: { y: 0.21, z: 0.6 }, to: { y: 0.21, z: -0.08 } },
  ),
  "bag-luggage-briefcase-opened": opened(
    () => AutoMovieArchetypeBag.part({ ...BAG.briefcase, kg: BAG.briefcase.mass }),
    { from: { y: 0.185, z: 0.6 }, to: { y: 0.185, z: -0.05 } },
  ),
  "bag-luggage-handbag-opened": opened(
    () => AutoMovieArchetypeBag.part({ ...BAG.handbag, kg: BAG.handbag.mass }),
    { from: { y: 0.6 }, to: { y: 0.01 } },
  ),
  "bag-luggage-duffel-opened": opened(
    () => AutoMovieArchetypeBag.part({ ...BAG.duffel, kg: BAG.duffel.mass }),
    { from: { y: 0.8 }, to: { y: 0.01 } },
  ),
  "bag-luggage-toolbox-own-size-opened": opened(
    () => AutoMovieArchetypeBag.part({ ...BAG.toolbox, kg: BAG.toolbox.mass, sizes: "specimen", width: 0.6, height: 0.3, depth: 0.32, build: { wall: 0.004, seam: 0.9 } }),
    { from: { y: 0.8, z: 0.1 }, to: { y: 0.01, z: 0.1 } },
  ),
  "bag-luggage-by-its-parts": {
    create: () => satchel(),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      partReaches("strap", "y", "max", 0.78),
      partReaches("handle", "y", "max", 0.35),
      { name: "a handle without a length takes its share of the width", read: { type: "distance", from: { site: "leftHandleFoot" }, to: { site: "rightHandleFoot" } }, equals: 0.152 },
    ],
  },
  "bag-luggage-by-its-parts-opened": {
    create: () => satchel(),
    state: travelEndState("lid"),
    promises: [
      { name: "the strap turns up with the lid it stands on", read: { type: "distance", from: { site: "leftStrapFoot" }, to: { site: "leftHandleFoot" } }, equals: 0.019 },
      { name: "nothing stands before the open hollow", read: { type: "crossings", from: { at: { y: 0.8 } }, to: { at: { y: 0.01 } } }, equals: 0 },
    ],
  },
  ...faultyCases(satchel, {
    "bag-luggage-by-its-parts-without-a-pull": [{ pullHeight: 1 }, OTHER_KIND_REASON],
    "bag-luggage-by-its-parts-with-two-handle-heights": [{ handleDrop: 0.1 }, OTHER_KIND_REASON],
  }),
  "bag-luggage-suitcase-own-size": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.suitcase, kg: BAG.suitcase.mass, sizes: "specimen", width: 0.36, height: 0.5, depth: 0.2, pullHeight: 0.95, load: 5, build: { seam: 0.6 } }),
    promises: [
      RESTING_PROMISE,
      { name: "the lid is as deep as its seam leaves it", read: { type: "extent", parts: ["lid"], along: "z" }, equals: 0.08 },
      { name: "the case is as deep as given", read: { type: "extent", parts: ["body", "lid"], along: "z" }, equals: 0.2 },
      { name: "the shut lid covers the hollow", read: { type: "crossings", from: { at: { y: 0.25, z: 0.6 } }, to: { at: { y: 0.25, z: 0.05 } } }, least: 1 },
      { name: "the load clears the posts of the pull bar", read: { type: "gap", from: ["contents"], to: ["pull-post-left", "pull-post-right"] }, least: 0.001 },
    ],
  },
  "bag-luggage-handbag-too-thin": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.handbag, kg: BAG.handbag.mass, sizes: "specimen", width: 0.3, height: 0.28, depth: 0.015 }),
    faults: "The bag's walls fit before its seam.",
  },
  "bag-luggage-suitcase-in-use": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.suitcase, kg: BAG.suitcase.mass, model: "lufthansa", pull: "pull100", hoist: true, wheels: WHEELS, zip: ZIP }),
    state: travelEndState({ leftWheel: "travel", rightWheel: "travel", zipSlide: "travel", telescope: "travel" }),
    promises: [
      RESTING_PROMISE, ...WHEEL_FACTS, pullAt(0.4),
      { name: "the drawn bar stands at its pull height", read: { type: "distance", from: { at: {} }, to: { site: "pullGrip" }, along: "y" }, equals: { read: { type: "dimension", id: "pullHeight" } } },
    ],
  },
  "bag-luggage-backpack-worn": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.backpack, kg: BAG.backpack.mass, wear: { strapClearance: 0.12 } }),
    promises: [
      RESTING_PROMISE, facingPromise("wear", "z", 180), facingPromise("leftShoulderLoop", "z", 180), facingPromise("rightShoulderLoop", "z", 180),
      facingPromise("leftStrapMouth", "z", 180), facingPromise("rightStrapMouth", "z", 180),
      ...["left", "right"].map((side): IArchetypePromise => (
        { name: `the ${side} strap leaves its clearance before the panel`, read: { type: "gap", from: [`strap-${side}`], to: ["body", "back"] }, equals: { read: { type: "dimension", id: "strapClearance" } } }
      )),
      ...["left", "right"].map((side): IArchetypePromise => (
        { name: `the ${side} opening runs along its strap`, read: { type: "size", site: `${side}StrapMouth`, of: "width" }, most: { read: { type: "size", site: `${side}StrapGrip`, of: "length" } }, least: { read: { type: "dimension", id: "height" }, times: 0.7 } }
      )),
      { name: "the left strap is on the wearer's left", read: { type: "distance", from: { at: {} }, to: { site: "leftStrapMouth" }, along: "x" }, equals: { read: { type: "dimension", id: "width" }, times: -0.25 } },
      { name: "the right strap is on the wearer's right", read: { type: "distance", from: { at: {} }, to: { site: "rightStrapMouth" }, along: "x" }, equals: { read: { type: "dimension", id: "width" }, times: 0.25 } },
    ],
  },
  "bag-luggage-tote-zipped": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.tote, kg: BAG.tote.mass, zip: ZIP }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, pullAt(-0.35), facingPromise("zipPull", "z", 0), facingPromise("zipTrack", "z", 0),
      { name: "the pocket lies on the front wall", read: { type: "gap", from: ["zip-pocket"], to: ["wall-front"] }, equals: 0 },
      { name: "the pull hangs before the wall", read: { type: "gap", from: ["zip-pull"], to: ["wall-front"] }, least: 0.005 },
      { name: "the pull ends above the pocket's foot", read: { type: "distance", from: { parts: ["zip-pocket"], align: { y: "min" } }, to: { parts: ["zip-pull"], align: { y: "min" } }, along: "y" }, least: 0 },
    ],
  },
  "bag-luggage-tote-unzipped": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.tote, kg: BAG.tote.mass, zip: ZIP }),
    state: travelEndState("zipSlide"),
    promises: [pullAt(0.35)],
  },
  "bag-luggage-wheels-wider-than-case": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.suitcase, kg: BAG.suitcase.mass, model: "lufthansa", pull: "pull100", wheels: { diameter: 0.06, width: 0.2 } }),
    faults: "The two wheels stand apart under the case's back.",
  },
  "bag-luggage-pull-tab-past-the-top": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.suitcase, kg: BAG.suitcase.mass, model: "lufthansa", pull: "pull100", zip: { pullLength: 0.05 } }),
    faults: "The pull tab lies on the bag's top.",
  },
  "bag-luggage-pull-tab-below-the-pocket": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.tote, kg: BAG.tote.mass, zip: { pullLength: 0.12 } }),
    faults: "The pull tab hangs on the pocket.",
  },
  "bag-luggage-tote-without-walls": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.tote, kg: BAG.tote.mass, height: 0.01 }),
    faults: "The bag's walls rise above its bottom.",
  },
  "bag-luggage-tote-without-width": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.tote, kg: BAG.tote.mass, width: 0.02 }),
    faults: "The bag's side walls stand apart.",
  },
  "bag-luggage-tote-without-depth": {
    create: () => AutoMovieArchetypeBag.part({ ...BAG.tote, kg: BAG.tote.mass, depth: 0.02 }),
    faults: "The bag's front and back walls stand apart.",
  },
};
