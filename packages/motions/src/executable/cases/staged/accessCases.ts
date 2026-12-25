import { AutoMovieArchetypeAccessHardware, AutoMovieArchetypeDoor } from "@automovie/archetypes";
import type { IAutoMovieFrameReference, IAutoMovieInstantReference } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { propAct } from "./propAct";

const { REFERENCE, create } = AutoMovieArchetypeAccessHardware;

/**
 * A door that is unlocked by a key, a card and a code, knocked on and rung at.
 *
 * The door, the reader and the bell stand before the person `a` and look at them. All places,
 * degrees and seconds are chosen.
 */
export function accessCases(): readonly IStagedCase[] {
  return [key(), card(), code(), knock(), ring()];
}

/** The key comes to the axis of the lock, goes in, turns the bolt back, turns back itself and comes out. */
function key(): IStagedCase {
  const [gap, depth, turn] = [0.05, -0.025, 90];
  const tip = facing(onPart("key", "tip"));
  const hole = onPart("door", "keyhole");
  const over = (y: number, degrees: number = 0): IAutoMovieFrameReference => shifted(hole, { y }, turnedBy("y", degrees));
  const beside = { type: "distance", from: hole, to: onPart("key", "tip") } as const;
  return companyCase("access-key", {
    seconds: 4.2,
    things: () => [door([{ of: "deadboltThumbturn", value: turn }]), inHand.placed(hardware("key"))],
    does: () => [
      // The key lies flat between the pads, with its blade the way the fingers point.
      inHand.pinched("key", { site: "bowGrip", out: AXES.up, fingers: AXES.left }),
      propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.3, null),
      propAct.passes("opens", BEGIN, [
        comesTo(tip, over(gap), 0.9), comesTo(tip, over(depth), 0.4), comesTo(tip, over(depth, turn), 0.5), comesTo(tip, over(depth), 0.5), comesTo(tip, over(gap), 0.4),
      ]),
      AutoMovieMotionPosture.play({
        id: "bolt", location: here(), from: at("opens/arrival1"), body: "door", pace: { type: "keyed" },
        keys: [{ when: 0, values: [{ of: "deadboltThumbturn", value: turn }] }, { when: 0.5, values: [{ of: "deadboltThumbturn", value: 0 }] }],
      }),
      propAct.home(at("opens/end"), "right", 0.7),
      ...(["x", "z"] as const).map((side) => promised(`the blade stays on the axis of the lock along ${side}`, here(), during(at("opens/arrival0"), at("opens/arrival4")), { ...beside, along: { x: 0, y: 0, z: 0, [side === "x" ? "x" : "y"]: 1 } }, { least: -0.002, most: 0.002 })),
    ],
  });
}

/** A card that is laid on the reader and taken away. */
function card(): IStagedCase {
  return companyCase("access-card", {
    seconds: 3, things: () => [pad(), inHand.placed(hardware("keycard", "card"))],
    does: () => [
      // The free face looks away from the palm.
      inHand.pinched("card", { at: { x: -0.03, y: 0, z: 0 }, out: AXES.down, fingers: AXES.left }),
      propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.3, null),
      propAct.presses("taps", BEGIN, onPart("card", "tapFace"), [[onPart("pad", "cardZone"), 1.05, 0.6]], { clear: 0.08, hold: propAct.nearly(5) }),
      propAct.home(at("taps/end"), "right", 0.6),
    ],
  });
}

/** Three digits and the enter key, one after another. */
function code(): IStagedCase {
  return companyCase("access-keypad", {
    seconds: 4.2, things: () => [pad()],
    does: () => [
      points(),
      propAct.presses("types", BEGIN, "rightIndexTip", [[worked("pad", "keys2"), 0.8, 0.12], [worked("pad", "keys5"), 0.3, 0.12], [worked("pad", "keys0"), 0.3, 0.12], [worked("pad", "enterKey"), 0.3, 0.12]]),
      propAct.home(at("types/end"), "right", 0.6),
    ],
  });
}

/** Three raps of the knuckles. */
function knock(): IStagedCase {
  // The knuckles look the way the fingers of an open hand point.
  const knuckles = shifted(onPart("a", "rightPalm"), limbs.arms({ y: -0.02, z: 0.09 }), turnedBy("x", 90));
  // The panel reaches from edge to edge, so its middle is as high as a hip.
  const leaf = shifted(onPart("door", "knockPanel"), { z: -0.35 });
  return companyCase("access-knock", {
    seconds: 3.2, things: () => [door()],
    does: () => [
      propAct.shapes("fist", BEGIN, "right", FINGERS.fist, 0.5, 1.4),
      propAct.presses("raps", BEGIN, knuckles, [[leaf, 0.8, 0.06], [leaf, 0.22, 0.06], [leaf, 0.22, 0.06]], { clear: 0.06, hold: { ...propAct.nearly(35), x: OPEN } }),
      propAct.home(at("raps/end"), "right", 0.6),
    ],
  });
}

/** The button goes in under a finger and comes out with it. */
function ring(): IStagedCase {
  const { travel } = REFERENCE.doorbell;
  return companyCase("access-doorbell", {
    seconds: 2.8, things: () => [placeModel({ declaration: create({ location: here(), id: "bell", kind: "doorbell", ...REFERENCE.doorbell }), at: { x: -0.15, y: 1.2, z: 0.5 }, facing: 180, fixed: true })],
    does: () => [
      points(),
      propAct.drives({
        id: "rings", from: BEGIN, joint: ["bell", "button"], arrives: 0.8, values: [[travel, 0.1], [travel, 0.4], [0, 0.1]], lasts: 0,
        join: { a: worked("bell", "button"), b: facing(onPart("a", "rightIndexTip")), hold: propAct.nearly(40) },
      }),
      propAct.home(at("rings/end"), "right", 0.6),
    ],
  });
}

/** A shut door whose outside and lock look at the person. */
function door(values: NonNullable<Parameters<typeof companyCase>[1]["persons"]>[number]["values"] = []): IPlacedModel {
  const { body, ...placed } = placeModel({
    declaration: AutoMovieArchetypeDoor.create({
      location: here(), kind: "hinged", hinge: "right", id: "door", hardware: "lever",
      deadbolt: { rise: 0.08, cylinderDiameter: 0.022, cylinderProjection: 0.008, thumbturnLength: 0.045, turn: 90 },
    }, 31), at: { x: -0.55, y: 0, z: 0.55 }, facing: 180, fixed: true,
  });
  return { ...placed, body: { ...body, ...(body.start === undefined ? {} : { start: { ...body.start, values } }) } };
}

/** A reader with its keys, on the wall before the right shoulder. */
function pad(): IPlacedModel {
  return placeModel({ declaration: create({ location: here(), id: "pad", kind: "accessKeypad", ...REFERENCE.accessKeypad }), at: { x: -0.12, y: 1.25, z: 0.48 }, facing: 180, fixed: true });
}

function hardware(kind: "key" | "keycard", id: string = kind): IPlacedModel {
  return placeModel({ declaration: kind === "key" ? create({ location: here(), id, kind, ...REFERENCE.key }) : create({ location: here(), id, kind, ...REFERENCE.keycard }), at: { x: 0, y: 0, z: 0 } });
}

/** The index points out of the hand. */
function points() {
  return propAct.shapes("points", BEGIN, "right", FINGERS.one, 0.5, null);
}

/** The place on a button, whose own name is that of the part that moves. */
function worked(thing: string, button: string): IAutoMovieFrameReference {
  return onPart(thing, `${button}#contact`);
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
