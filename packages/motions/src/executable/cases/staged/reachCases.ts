import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type { IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGesture } from "../../../templates/expression/expressive/AutoMovieMotionGesture";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { feetStay } from "./feetStay";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { standingCase } from "./standingCase";

/**
 * A hand sent to a low place keeps both feet where they stand and lowers the body to it. A
 * finger points at a mark and the arm comes back. The trunk goes along where the arm is too short,
 * and an arm goes round somebody else. A place or a mark out of reach is told, and the body still
 * goes as near as it can.
 */
export function reachCases(): readonly IStagedCase[] {
  return [
    {
      name: "reach-low",
      stage: (person) => {
        const placed: IPlacedModel = placePerson({ id: "a", person, at: ORIGIN });
        const load: IPlacedModel = crate({ x: -0.2, y: 0, z: 0.35 });
        return {
          seconds: 1.4, bodies: [GROUND, placed.body, load.body], declarations: [placed.declaration, load.declaration],
          statements: [
            AutoMovieMotionContact.hold({
              id: "takes", location: here(), from: at(STAGE_START.id, 0.3), arrives: 0.8, lasts: null,
              // The fingers lie across the bar, and the hand may turn round it.
              ...barGrip.join("right", { on: onPart("load", "rightGrip"), radius: 0.018 }), lead: 0,
              stance: { ...UNSTATED, bearings: feetStay("a"), balanced: ["a"] },
            }),
            // The handle lies below a hand that hangs at the side.
            promised("the hips sink", here(), at("takes/contact"), {
              type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: { x: 0, y: 1, z: 0 },
            }, { most: limbs.leg(-0.022) }),
          ],
        };
      },
    },
    {
      name: "reach-point-at",
      stage: (person) => {
        const placed: IPlacedModel = placePerson({ id: "a", person, at: ORIGIN });
        const tip = onPart("a", "rightIndexTip");
        return {
          seconds: 1.3, bodies: [GROUND, placed.body], declarations: [placed.declaration],
          statements: [
            AutoMovieMotionGesture.gesture({
              id: "points", location: here(), from: STAGE_START, stance: { ...UNSTATED, bearings: feetStay("a"), balanced: ["a"] },
              strokes: [{
                arrives: 0.6, places: [], shakes: [], lasts: 0,
                shape: [
                  { coordinate: { body: "a", of: "rightLowerArm", axis: "flexion" }, value: 0, spread: 5 },
                  ...["flexion", "abduction"].map((axis) => ({ coordinate: { body: "a", of: "rightHand", axis }, value: 0, spread: 5 })),
                  ...["Middle", "Ring", "Little"].map((digit) => ({ coordinate: { body: "a", of: `right${digit}Proximal`, axis: "flexion" }, value: 80, spread: 2 })),
                ],
              }],
              aims: [{ frame: tip, axis: { x: 0, y: 1, z: 0 }, toward: fromChest({ x: -0.2, y: 0.15, z: 1.2 }), within: 2, arrives: 0.6 }],
              returns: [{ end: tip, target: held(tip, STAGE_START), arrives: 0.4, stance: UNSTATED }],
            }),
            promised("the finger is raised", here(), at("points/stroke0"), { type: "distance", from: held(tip, STAGE_START), to: tip }, { least: limbs.metre(0.3) }),
            // The mark is ahead of the shoulder at about its height, so the straight arm is within 18 degrees of the way ahead.
            promised("the arm goes straight ahead", here(), at("points/stroke0"), {
              type: "angle", a: { type: "world" }, axisA: AHEAD, axisB: AHEAD,
              b: { type: "aimed", from: onPart("a", "rightUpperArm"), axis: AHEAD, toward: tip },
            }, { most: 18 }),
          ],
        };
      },
    },
    {
      // A straight arm that turns at its shoulder alone reaches no direction behind the back at shoulder height.
      name: "reach-point-behind-the-shoulder",
      stage: (person) => {
        const placed: IPlacedModel = placePerson({ id: "a", person, at: ORIGIN });
        return {
          seconds: 1.3, bodies: [GROUND, placed.body], declarations: [placed.declaration], misses: ["points/way/points"],
          statements: [AutoMovieMotionReach.look({
            id: "points", location: here(), from: STAGE_START, frame: onPart("a", "rightIndexTip"), axis: { x: 0, y: 1, z: 0 },
            toward: fromChest({ x: 0, y: 0.1, z: -0.5 }), within: 2, arrives: 0.6, lasts: 0.4,
            by: ["x", "y", "twist"].map((axis) => ({ body: "a", of: "rightUpperArm", axis })),
          })],
        };
      },
    },
    // From near to a place where the arm alone is too short, and back again, over feet that stay.
    standingCase("reach-near-and-far", 3.2, () => [
      propAct.passes("reaches", at(STAGE_START.id, 0.3), [propAct.comes(PALM, NEAR, 0.6), propAct.comes(PALM, fromChest({ x: -0.2, y: 0, z: 0.85 }), 0.8), propAct.comes(PALM, NEAR, 0.8)]),
      seen.moved("chest", "reaches/arrival0", "reaches/arrival1", { least: limbs.leg(0.054) }, seen.AHEAD), seen.moved("chest", "reaches/arrival1", "reaches/arrival2", { most: limbs.leg(-0.054) }, seen.AHEAD),
    ]),
    // The palm comes down to the ground beside the toes.
    standingCase("reach-floor", 2.8, () => [
      propAct.passes("reaches", at(STAGE_START.id, 0.3), [propAct.comes(PALM, worldAt({ x: -0.2, y: 0.03, z: 0.4 }), 1.1)]), propAct.home(at("reaches/end", 0.2), "right", 1),
      seen.moved("hips", STAGE_START.id, "reaches/arrival0", { most: limbs.leg(-0.054) }, seen.UP),
    ]),
    // The arm goes round somebody who stands before the person and looks the same way.
    companyCase("reach-round-from-behind", {
      seconds: 2.4, persons: [{ id: "a" }, { id: "b", person: "f-small", at: { x: 0, y: 0, z: 0.4 } }],
      does: () => [
        propAct.passes("goes out", at(STAGE_START.id, 0.3), [propAct.comes(PALM, fromChest({ x: -0.38, y: 0, z: 0.1 }, "b"), 0.4)]),
        propAct.presses("lies", at("goes out/end"), "rightPalm", [[onPart("b", "sternum"), 0.45, 0.6]], { clear: 0.04, hold: propAct.nearly(50) }),
        seen.past(PALM, onPart("b", "chest"), seen.AHEAD, "lies/contact0", { least: limbs.metre(0.03, "b") }),
      ],
    }),
    {
      // Nobody reaches three metres without a step, and none is stated.
      name: "reach-beyond-the-arm",
      stage: (person) => {
        const placed: IPlacedModel = placePerson({ id: "a", person, at: ORIGIN });
        const load: IPlacedModel = crate({ x: -0.2, y: 0, z: 3 });
        return {
          seconds: 1.4, bodies: [GROUND, placed.body, load.body], declarations: [placed.declaration, load.declaration], misses: ["reaches/way/arrives"],
          statements: [AutoMovieMotionReach.bring({
            id: "reaches", location: here(), from: at(STAGE_START.id, 0.3), arrives: 0.8, end: onPart("a", "rightPalm"), target: onPart("load", "rightGrip"),
            stance: { ...UNSTATED, bearings: feetStay("a"), balanced: ["a"] },
          })],
        };
      },
    },
  ];
}

/** An empty carton with a bar at each side that stands on the ground at a place. */
function crate(place: IAutoMovieVector3): IPlacedModel {
  return placeModel({
    declaration: AutoMovieArchetypeBox.create({ location: here(), id: "load", width: 0.3, depth: 0.28, height: 0.2, mass: 0.6, sideHandles: true }, 1),
    at: place, fixed: true,
  });
}

/** A place that stays where it is, metres to the left, up and ahead of the chest at the begin. */
function fromChest(by: IAutoMovieVector3, body: string = "a"): IAutoMovieFrameReference {
  return shifted(held(onPart(body, "chest"), STAGE_START), by);
}

const NEAR: IAutoMovieFrameReference = fromChest({ x: -0.2, y: -0.1, z: 0.45 });
const PALM = onPart("a", "rightPalm");
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
