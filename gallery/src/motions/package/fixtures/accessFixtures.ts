import { AutoMovieArchetypeAccessHardware, AutoMovieArchetypeDoor } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance } from "@automovie/interface";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { at, fixture, inHand, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/accessFixtures.ts", line: 1, column: 1,
};

const { REFERENCE, create } = AutoMovieArchetypeAccessHardware;

/** A door is unlocked by a key, a card and a code, knocked on and rung at. */
export function accessFixtures(): readonly MotionFixture[] {
  return [key(), card(), code(), knock(), ring()];
}

/** A shut door whose outside and lock are before the performer. */
function door(): IAutoMovieMotionPerformance.IProp {
  return fixture("door", AutoMovieArchetypeDoor.create({
    location: LOCATION, kind: "hinged", hinge: "right", id: "door", hardware: "lever",
    deadbolt: { rise: 0.08, cylinderDiameter: 0.022, cylinderProjection: 0.008, thumbturnLength: 0.045, turn: 90 },
  }, 31), at(-0.55, 0, 0.55, 180));
}

function key(): MotionFixture {
  const [gap, depth, turn] = [0.05, 0.025, 90] as const;
  return work({
      props: [door(), inHand("key", create({ location: LOCATION, id: "key", kind: "key", ...REFERENCE.key }), "right", "bowGrip")],
      play: act("unlockKnockAndRing", {
      mode: "key", hand: "right", key: "key", lock: siteOf("door", "keyhole"), gap, depth, turn,
      body: { gaze: { target: siteOf("door", "keyhole"), recruit: "head" } },
      pace: { approach: 0.9, push: 0.4, turn: 0.5, hold: 0.2, withdraw: 0.7 },
    }),
  });
}

/** A reader with its keys on the wall before the right shoulder. */
function pad(): IAutoMovieMotionPerformance.IProp {
  return fixture("pad", create({ location: LOCATION, id: "pad", kind: "accessKeypad", ...REFERENCE.accessKeypad }), at(-0.12, 1.25, 0.48, 180));
}

function card(): MotionFixture {
  const gap = 0.08;
  return work({
      props: [pad(), inHand("card", create({ location: LOCATION, id: "card", kind: "keycard", ...REFERENCE.keycard }), "right", "pinch")],
      play: act("unlockKnockAndRing", {
      mode: "cardTap", hand: "right", card: "card", face: "tapFace", reader: siteOf("pad", "cardZone"), gap,
      pace: { approach: 0.8, touch: 0.25, dwell: 0.6, withdraw: 0.6 },
    }),
  });
}

function code(): MotionFixture {
  return work({
      props: [pad()],
      play: act("unlockKnockAndRing", {
      mode: "keypad", hand: "right", keypad: "pad", code: "250", enter: true, digit: "indexTip", travel: REFERENCE.accessKeypad.travel,
      reach: 0.8, dwell: 0.12, gap: 0.3, withdraw: 0.6, body: { gaze: { target: siteOf("pad", "keys5"), recruit: "head" } },
    }),
  });
}

function knock(): MotionFixture {
  const [gap, raps] = [0.06, 3] as const;
  return work({
      props: [door()],
      play: act("unlockKnockAndRing", {
      // Up the door from the middle of its panel to the height of the chest.
      mode: "knock", hand: "right", raps, gap,
      panel: { type: "proportional", of: siteOf("door", "knockPanel"), x: { from: point0(-0.18) }, z: { metres: -0.35 } },
      pace: { approach: 0.8, rap: 0.28, withdraw: 0.6 },
    }),
  });
}

/** A place in the world this far to the left of the performer. */
function point0(x: number) {
  return world(x, 0, 0);
}

function ring(): MotionFixture {
  const { doorbell } = REFERENCE;
  return work({
      props: [fixture("bell", create({ location: LOCATION, id: "bell", kind: "doorbell", ...doorbell }), at(-0.15, 1.2, 0.5, 180))],
      play: act("unlockKnockAndRing", {
      mode: "doorbell", hand: "right", bell: "bell", digit: "indexTip", travel: doorbell.travel, pace: { approach: 0.8, press: 0.5, withdraw: 0.6 },
    }),
  });
}
