import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGesture } from "../../../templates/expression/expressive/AutoMovieMotionGesture";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { feetStay } from "./feetStay";
import { promised } from "./promised";

/**
 * A hand sent to a low place keeps both feet where they stand and lowers the body to it. A
 * finger points at a mark and the arm comes back. A place or a mark out of reach is told, and
 * the body still goes as near as it can.
 */
export function reachCases(): readonly IStagedCase[] {
  return [
    ...(["f-small", "m-average", "m-tall"] as const).map((person): IStagedCase => ({
      name: `reach-low-${person}`,
      stage: () => {
        const placed: IPlacedModel = placePerson({ id: "a", person, at: ORIGIN });
        const load: IPlacedModel = crate({ x: -0.2, y: 0, z: 0.35 });
        return {
          seconds: 1.4, bodies: [GROUND, placed.body, load.body], declarations: [placed.declaration, load.declaration],
          statements: [
            AutoMovieMotionContact.hold({
              id: "takes", location: here(), from: at(STAGE_START.id, 0.3), arrives: 0.8, lasts: null,
              // The fingers point down across the bar, and the hand may turn round it.
              a: onPart("load", "right"), b: facing(onPart("a", "rightPalm")), lead: 0, hold: { turnY: { type: "held", value: -90 }, turnZ: { type: "open" } },
              stance: { ...UNSTATED, bearings: feetStay("a"), balanced: ["a"] },
            }),
            // The handle lies below a hand that hangs at the side.
            promised("the hips sink", here(), at("takes/contact"), {
              type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: { x: 0, y: 1, z: 0 },
            }, { most: -0.02 }),
          ],
        };
      },
    })),
    {
      name: "reach-point-at",
      stage: () => {
        const placed: IPlacedModel = placePerson({ id: "a", person: "m-average", at: ORIGIN });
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
              aims: [{ frame: tip, axis: { x: 0, y: 1, z: 0 }, toward: worldAt({ x: -0.2, y: 1.35, z: 1.2 }), within: 2, arrives: 0.6 }],
              returns: [{ end: tip, target: held(tip, STAGE_START), arrives: 0.4, stance: UNSTATED }],
            }),
            promised("the finger is raised", here(), at("points/stroke0"), { type: "distance", from: held(tip, STAGE_START), to: tip }, { least: 0.3 }),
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
      stage: () => {
        const placed: IPlacedModel = placePerson({ id: "a", person: "m-average", at: ORIGIN });
        return {
          seconds: 1.3, bodies: [GROUND, placed.body], declarations: [placed.declaration], misses: ["points/way/points"],
          statements: [AutoMovieMotionReach.look({
            id: "points", location: here(), from: STAGE_START, frame: onPart("a", "rightIndexTip"), axis: { x: 0, y: 1, z: 0 },
            toward: worldAt({ x: 0, y: 1.3, z: -0.5 }), within: 2, arrives: 0.6, lasts: 0.4,
            by: ["x", "y", "twist"].map((axis) => ({ body: "a", of: "rightUpperArm", axis })),
          })],
        };
      },
    },
    {
      // Nobody reaches three metres without a step, and none is stated.
      name: "reach-beyond-the-arm",
      stage: () => {
        const placed: IPlacedModel = placePerson({ id: "a", person: "m-average", at: ORIGIN });
        const load: IPlacedModel = crate({ x: -0.2, y: 0, z: 3 });
        return {
          seconds: 1.4, bodies: [GROUND, placed.body, load.body], declarations: [placed.declaration, load.declaration], misses: ["reaches/way/arrives"],
          statements: [AutoMovieMotionReach.bring({
            id: "reaches", location: here(), from: at(STAGE_START.id, 0.3), arrives: 0.8, end: onPart("a", "rightPalm"), target: onPart("load", "right"),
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

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
