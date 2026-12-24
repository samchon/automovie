import { AutoMovieArchetypeControl, AutoMovieArchetypeDoor } from "@automovie/archetypes";
import type { IAutoMovieDirections, IAutoMovieInstantReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { gripOf } from "./gripOf";
import { promised } from "./promised";
import { propAct } from "./propAct";

/**
 * A door that is opened by its lever, one that is slid aside, and a dial that is turned both ways.
 *
 * A button is rung in `accessCases` and a drawer is drawn in `officeCases`. All places, degrees
 * and seconds are chosen.
 */
export function affordanceCases(): readonly IStagedCase[] {
  return [opened(), slid(), turned()];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const RADIUS: number = AutoMovieArchetypeDoor.BUILD.bar;

/** The lever goes down, the leaf comes toward the person, and the lever comes up in the hand. */
function opened(): IStagedCase {
  const [down, swing] = [50, 25] as const;
  const angle: number = (swing * Math.PI) / 180;
  return companyCase("affordance-door-lever", {
    seconds: 4,
    things: () => [doorOf(AutoMovieArchetypeDoor.create({ location: here(), id: "door", kind: "hinged", hinge: "right", hardware: "lever", hardwareHeight: 1, latchTurn: down }, 31))],
    does: () => [
      propAct.shapes("closes", BEGIN, "right", FINGERS.gripped, 0.7, at("presses/end")),
      propAct.drives({
        id: "presses", from: BEGIN, join: barGrip.join("right", { on: onPart("door", "pull"), radius: RADIUS, turn: 180 }), joint: ["door", "latch"], arrives: 0.8, values: [[down, 0.35], [down, 0.9], [0, 0.35]], lasts: 0.1,
      }),
      AutoMovieMotionPosture.play({
        id: "swings", location: here(), from: at("presses/value0"), body: "door", pace: { type: "eased" },
        keys: [{ when: 0, values: [{ of: "hinge", value: 0 }] }, { when: 0.9, values: [{ of: "hinge", value: swing }] }],
      }),
      propAct.home(at("presses/end"), "right", 0.6),
      // The hand is between half a metre and one metre from the hinges.
      seen.moved("rightPalm", "presses/value0", "swings/end", { least: 0.5 * Math.sin(angle), most: Math.sin(angle) }, AXES.back),
    ],
  });
}

/** The leaf runs to the right with the hand on its bar. */
function slid(): IStagedCase {
  const far = 0.35;
  return companyCase("affordance-door-slide", {
    seconds: 3.4,
    things: () => [doorOf(AutoMovieArchetypeDoor.create({ location: here(), id: "door", kind: "sliding", hinge: "right", hardwareHeight: 1.05, latchBackset: "2-3/4in" }, 31))],
    does: () => [
      propAct.shapes("closes", BEGIN, "right", FINGERS.gripped, 0.7, at("slides/end")),
      propAct.drives({ id: "slides", from: BEGIN, join: barGrip.join("right", { on: onPart("door", "pull"), radius: RADIUS }), joint: ["door", "slide"], arrives: 0.8, values: [[far, 1]], lasts: 0.2 }),
      propAct.home(at("slides/end"), "right", 0.6),
      // The bar is round, so the hand may roll a little about it.
      seen.moved("rightPalm", "slides/contact", "slides/value0", { least: far - 0.02, most: far + 0.02 }, AXES.right),
    ],
  });
}

/** The pads hold the bar of a selector and turn it to one stop and to the other one. */
function turned(): IStagedCase {
  const { turn } = AutoMovieArchetypeControl.SELECTOR;
  const [palm, contact] = [onPart("a", "rightPalm"), at("turns/contact")];
  // The hand keeps the attitude about the axis in which it took the bar, so it goes round with it.
  const hold: IAutoMovieDirections = { ...propAct.nearly(12), turnY: keptFrom(contact).turnY };
  const goneBy = (moment: string, degrees: number) => promised(`the hand has turned at ${moment}`, here(), at(`turns/${moment}`), {
    type: "angle", a: held(palm, contact), axisA: AXES.ahead, b: palm, axisB: AXES.ahead,
  }, { least: degrees - 24, most: degrees + 24 });
  return companyCase("affordance-dial", {
    seconds: 4,
    things: () => [placeModel({ declaration: AutoMovieArchetypeControl.create({ location: here(), id: "dial", kind: "dial", height: 1.2 }), at: { x: -0.2, y: 0, z: 0.48 }, facing: 180, fixed: true })],
    does: () => [
      propAct.shapes("pinches", BEGIN, "right", FINGERS.pinched, 0.6, at("turns/end")),
      propAct.drives({ id: "turns", from: BEGIN, join: propAct.worked(gripOf({ on: onPart("dial", "dial#contact"), hold })), joint: ["dial", "dial"], arrives: 0.8, values: [[turn, 0.5], [-turn, 0.8], [0, 0.5]], lasts: 0.1 }),
      propAct.home(at("turns/end"), "right", 0.6), goneBy("value0", turn), goneBy("value1", turn), goneBy("value2", 0),
    ],
  });
}

/** Shut, with its handle before the right shoulder and its hinges to the right. */
function doorOf(declaration: ReturnType<typeof AutoMovieArchetypeDoor.create>): IPlacedModel {
  return placeModel({ declaration, at: { x: -0.55, y: 0, z: 0.6 }, facing: 180, fixed: true });
}
