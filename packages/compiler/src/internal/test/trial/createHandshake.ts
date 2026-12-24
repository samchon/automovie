import type {
  IAutoMovieDirectionBounded,
  IAutoMovieFrameReference,
  IAutoMovieStaging,
} from "@automovie/interface";

import { askBalance } from "./askBalance";
import { atMoment } from "./atMoment";
import { closeOn } from "./closeOn";
import { createPersonHandsRig } from "./createPersonHandsRig";
import { digitsOf } from "./digitsOf";
import { facingInto } from "./facingInto";
import { handOf } from "./handOf";
import { hangArm } from "./hangArm";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { openDigit } from "./openDigit";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { poseArm } from "./poseArm";
import { spanOf } from "./spanOf";
import { standFeet } from "./standFeet";
import { standUpright } from "./standUpright";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_WORLD } from "./TRIAL_WORLD";
import { turnBy } from "./turnBy";

/**
 * Seconds of the act.
 *
 * @reference PMC8996188, one trained person with five partners, right-handed men:
 *   reach 0.92, contact 1.96, return 0.75, and a shake of 3 to 4 swings at 17.7 rad/s
 *   with a deviation of 2.4. When the digits have closed is test data.
 */
const SECONDS = { begin: 0, touch: 0.92, grip: 1.27, shaken: 1.27 + 3.5 * 0.355, apart: 2.88, end: 3.63 } as const;

/**
 * Share of both statures by which the people stand aside of each other, right hand toward
 * right hand. Test data: face to face the upper arms would have to point inward by about
 * 24 degrees, and here the hands meet 0.054 of a stature inward of each shoulder.
 */
const ASIDE: number = 0.075;

function within(most: number): IAutoMovieDirectionBounded {
  return { type: "bounded", least: -most, most };
}

/**
 * Two people who face each other shake their right hands.
 *
 * One relation holds, and the digits only wish to touch. The upright chest, the elbow
 * of 50 degrees, the upper arm and the bounds of the clasp are test data. No place is
 * stated for the clasp, so of two unequal people the one with the longer reach gives more.
 *
 * @param statures Metres, of both people.
 * @param apart Metres between them.
 * @param even Whether all digits close at one time.
 */
export function createHandshake(statures: readonly [number, number], apart: number, even: boolean = false): IAutoMovieStaging {
  const [first, second] = statures;
  const floor: IAutoMovieFrameReference = onBody("ground", "floor");
  const people = [
    { body: "a", other: "b", stature: first, under: floor },
    { body: "b", other: "a", stature: second, under: offsetFrom(floor, { x: -ASIDE * (first + second), y: 0, z: apart }, turnBy("y", 180)) },
  ] as const;
  const shaking = spanOf(atMoment("grip"), atMoment("shaken"));
  return {
    ...TRIAL_SETTING, id: "handshake", end: atMoment("end"),
    bodies: [
      placeGround(),
      ...people.map(({ body, stature, under }) => placeBody(body, createPersonHandsRig(stature, 22.9 * stature ** 2), {
        in: under, place: { position: { x: 0, y: 0.53 * stature, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      })),
    ],
    statements: [
      ...Object.entries(SECONDS).map(([id, second]) => momentAt(id, second)),
      ...people.flatMap(({ body, stature, under }) => standFeet(stature, 0, { prefix: `${body}-`, body, under })),
      {
        type: "relation", id: "clasp", location: TRIAL_LOCATION, during: spanOf(atMoment("touch"), atMoment("apart")), meet: "frames",
        a: onBody("a", "rightWeb"), b: facingInto(onBody("b", "rightWeb")),
        hold: { turnX: within(10), turnY: within(15), turnZ: within(10) },
        begin: { over: 0, approach: { from: atMoment("begin") } }, end: { over: 0 },
      },
      ...people.flatMap(({ body, other, under }) => [
        ...digitsOf(body, "right").flatMap((digit) => [
          ...openDigit(`${body}-opens${digit.name}`, digit, atMoment("touch")),
          ...closeOn(`${body}-closes${digit.name}`, digit, handOf(other, "right"), spanOf(atMoment("grip"), atMoment("apart", -0.1)), even ? 0 : digit.later),
        ]),
        ...standUpright(`${body}-`, atMoment("touch"), body, under),
        ...poseArm(`${body}-offers`, atMoment("touch"), body, "right", { elbow: 50, outward: 5 }),
        ...hangArm(`${body}-hangs`, atMoment("end"), body, "right"),
      ]),
      {
        type: "meeting", id: "skin", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")),
        a: handOf("a", "right"), b: handOf("b", "right"), law: { type: "solid", depth: 0.003 },
      },
      {
        type: "addition", id: "shake", location: TRIAL_LOCATION, during: shaking, ramp: 0.05,
        on: people.map(({ body }) => ({ type: "frame", frame: onBody(body, "rightWeb"), in: TRIAL_WORLD, move: { x: 0, y: 1, z: 0 } })),
        law: { type: "wave", period: 0.355, sines: [{ amplitude: -0.053, phase: 0 }] },
        size: { keys: [{ at: shaking.from, value: 1 }, { at: atMoment("shaken"), value: 0.04 }] },
      },
      askBalance("a", "b"),
    ],
  };
}
