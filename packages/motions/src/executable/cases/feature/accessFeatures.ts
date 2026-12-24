import { AutoMovieArchetypeAccessHardware, AutoMovieArchetypeDoor } from "@automovie/archetypes";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanAccess as Access } from "../../../templates/everyday/tasks/AutoMovieMotionHumanAccess";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, goesTo, gripsOn, point, region, siteAt, UP, workCase, X } from "./workCase";

const { at, fixture, inHand, siteOf } = socialActCase;
const { REFERENCE, create } = AutoMovieArchetypeAccessHardware;

/** A door is unlocked by a key, a card and a code, knocked on and rung at. */
export function accessFeatures(): readonly IMotionFeatureCase[] {
  return [key(), card(), code(), knock(), ring()];
}

const BACK = { x: 0, y: 0, z: -1 } as const;

/** Two millimetres: the props meet a place through a hand. */
const CLOSE = 0.002;

/** A shut door whose outside and lock are before the performer. */
function door(): IAutoMovieMotionPerformance.IProp {
  return fixture("door", AutoMovieArchetypeDoor.create({
    location: LOCATION, kind: "hinged", hinge: "right", id: "door", hardware: "lever",
    deadbolt: { rise: 0.08, cylinderDiameter: 0.022, cylinderProjection: 0.008, thumbturnLength: 0.045, turn: 90 },
  }, 31), at(-0.55, 0, 0.55, 180));
}

function key(): IMotionFeatureCase {
  const [gap, depth, turn] = [0.05, 0.025, 90] as const;
  // The bolt is out as the scene opens.
  const locked: IAutoMovieMotionPerformance.IProp = { ...door(), travels: { deadboltThumbturn: turn } };
  const tip = siteAt("key", "bladeTip");
  const hole = siteAt("door", "keyhole");
  /** On the axis of the lock, beside which nothing is allowed. */
  const axial = ([X, UP] as const).map((along): IMotionFeaturePromise => ({
    type: "past", point: tip, of: hole, along, during: actingDuring("aligned", "drawn"), minimum: -CLOSE, maximum: CLOSE,
  }));
  return workCase({
    name: "access-key",
    props: [locked, inHand("key", create({ location: LOCATION, id: "key", kind: "key", ...REFERENCE.key }), "right", "bowGrip")],
    play: Access.unlockKnockAndRing({
      mode: "key", hand: "right", key: "key", lock: siteOf("door", "keyhole"), gap, depth, turn,
      bolt: { prop: "door", articulation: "deadboltThumbturn", travel: -turn },
      body: { gaze: { target: siteOf("door", "keyhole"), recruit: "head" } },
      pace: { approach: 0.9, push: 0.4, turn: 0.5, hold: 0.2, withdraw: 0.7 },
    }),
    promises: [
      actingOrder("aligned", "inserted", "turned", "returned", "drawn"), gripsOn("right", "key", "bowGrip", "start", "end"), ...axial,
      { type: "past", point: tip, of: hole, along: BACK, during: actingAt("aligned", "drawn"), minimum: gap - CLOSE, maximum: gap + CLOSE },
      { type: "past", point: tip, of: hole, along: AHEAD, during: actingDuring("inserted", "returned"), minimum: depth - CLOSE, maximum: depth + CLOSE },
      // The lower fingers go to the left as the key turns clockwise, and come back.
      { type: "travel", point: region("littleTipRight"), from: actingEvent("inserted"), to: actingEvent("turned"), along: X, minimum: 0.02 },
      { type: "travel", point: region("littleTipRight"), from: actingEvent("inserted"), to: actingEvent("returned"), maximum: 0.01 },
    ],
  });
}

/** A reader with its keys on the wall before the right shoulder. */
function pad(): IAutoMovieMotionPerformance.IProp {
  return fixture("pad", create({ location: LOCATION, id: "pad", kind: "accessKeypad", ...REFERENCE.accessKeypad }), at(-0.12, 1.25, 0.48, 180));
}

function card(): IMotionFeatureCase {
  const gap = 0.08;
  const face = siteAt("card", "tapFace");
  const zone = siteAt("pad", "cardZone");
  return workCase({
    name: "access-card",
    props: [pad(), inHand("card", create({ location: LOCATION, id: "card", kind: "keycard", ...REFERENCE.keycard }), "right", "pinch")],
    play: Access.unlockKnockAndRing({
      mode: "cardTap", hand: "right", card: "card", face: "tapFace", reader: siteOf("pad", "cardZone"), gap,
      pace: { approach: 0.8, touch: 0.25, dwell: 0.6, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("lined", "tapped", "tappedLeft", "lifted"), gripsOn("right", "card", "pinch", "start", "end"),
      { type: "meet", a: face, b: zone, during: actingDuring("tapped", "tappedLeft"), within: CLOSE, flat: true },
      { type: "past", point: face, of: zone, along: BACK, during: actingAt("lined", "lifted"), minimum: gap - CLOSE, maximum: gap + CLOSE },
      { type: "last", from: actingEvent("tapped"), to: actingEvent("tappedLeft"), minimum: 0.6 - 1e-6, maximum: 0.6 + 1e-6 },
    ],
  });
}

function code(): IMotionFeatureCase {
  const keys = ["keys2", "keys5", "keys0", "enterKey"] as const;
  return workCase({
    name: "access-keypad",
    props: [pad()],
    play: Access.unlockKnockAndRing({
      mode: "keypad", hand: "right", keypad: "pad", code: "250", enter: true, digit: "indexTip", travel: REFERENCE.accessKeypad.travel,
      reach: 0.8, dwell: 0.12, gap: 0.3, withdraw: 0.6, body: { gaze: { target: siteOf("pad", "keys5"), recruit: "head" } },
    }),
    promises: [
      actingOrder(...keys.flatMap((_, i) => [`key${i + 1}`, `key${i + 1}Up`])),
      ...keys.map((site, i): IMotionFeaturePromise => ({
        type: "meet", a: region("indexTipRight"), b: siteAt("pad", site), during: actingAt(`key${i + 1}`), within: 0.005,
      })),
    ],
  });
}

function knock(): IMotionFeatureCase {
  const [gap, raps] = [0.06, 3] as const;
  const leaf = siteAt("door", "knockPanel");
  const wrist = { type: "joint", bone: "rightHand" } as const;
  return workCase({
    name: "access-knock",
    props: [door()],
    play: Access.unlockKnockAndRing({
      // Up the door from the middle of its panel to the height of the chest.
      mode: "knock", hand: "right", raps, gap,
      panel: { type: "proportional", of: siteOf("door", "knockPanel"), x: { from: point0(-0.18) }, z: { metres: -0.35 } },
      pace: { approach: 0.8, rap: 0.28, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("knocking", "rap1", "rap2", "rap3", "knocked"),
      { type: "travel", point: wrist, from: actingEvent("knocking"), to: actingEvent("rap1"), along: AHEAD, minimum: 0.03 },
      { type: "travel", point: wrist, from: actingEvent("rap3"), to: actingEvent("knocked"), along: BACK, minimum: 0.03 },
      // No finger is behind the face of the door.
      { type: "past", point: wrist, of: leaf, along: BACK, during: actingDuring("knocking", "knocked"), minimum: 0.03 },
    ],
  });
}

/** A place in the world this far to the left of the performer. */
function point0(x: number) {
  return socialActCase.world(x, 0, 0);
}

function ring(): IMotionFeatureCase {
  const { doorbell } = REFERENCE;
  return workCase({
    name: "access-doorbell",
    props: [fixture("bell", create({ location: LOCATION, id: "bell", kind: "doorbell", ...doorbell }), at(-0.15, 1.2, 0.5, 180))],
    play: Access.unlockKnockAndRing({
      mode: "doorbell", hand: "right", bell: "bell", digit: "indexTip", travel: doorbell.travel, pace: { approach: 0.8, press: 0.5, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("bell1", "bell1Up"),
      { type: "meet", a: region("indexTipRight"), b: siteAt("bell", "button"), during: actingDuring("bell1", "bell1Up"), within: 0.005 },
      goesTo("bell", "button", "start", "bell1", AHEAD, doorbell.travel - 1e-4),
      { type: "past", point: region("indexTipRight"), of: point(0, 0, 0.5), along: BACK, during: actingAt("end"), minimum: 0.1 },
    ],
  });
}

const LOCATION = here();
