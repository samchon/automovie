import type {
  IAutoMovieDirectionBounded,
  IAutoMovieDirections,
  IAutoMovieFrameBetween,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
} from "@automovie/interface";

import { askBalance } from "./askBalance";
import { atMoment } from "./atMoment";
import { closeOn } from "./closeOn";
import { createPersonHandsRig } from "./createPersonHandsRig";
import { facingInto } from "./facingInto";
import { handOf } from "./handOf";
import { hangArm } from "./hangArm";
import type { ITrialDigit } from "./ITrialDigit";
import { laceDigits } from "./laceDigits";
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

/** Seconds of the act. All of them are test data. */
const SECONDS = { begin: 0, entered: 0.9, touch: 1.2, grip: 1.55, loose: 3, apart: 3.3, end: 4 } as const;

/** The two hands that meet: the left one of `a` and the right one of `b`, who stands at the left of `a`. */
const HANDS = [{ body: "a", other: "b", side: "left", opposite: "right" }, { body: "b", other: "a", side: "right", opposite: "left" }] as const;

function within(most: number): IAutoMovieDirectionBounded {
  return { type: "bounded", least: -most, most };
}

/** The joints at both ends of the first segment of a digit. Their mean is its middle. */
function endsOf({ links: [first, second] }: ITrialDigit): readonly IAutoMovieFrameBetween.IMember[] {
  return [first, second].map(({ body, part }) => ({ frame: onBody(body, part), weight: 1 }));
}

function meanOf(...digits: readonly ITrialDigit[]): IAutoMovieFrameBetween {
  return { type: "between", members: digits.flatMap(endsOf) };
}

/**
 * Two people who stand side by side lace the fingers of the hands between them, hold
 * and part.
 *
 * The digits stand between each other before the palms meet, and open again before
 * they part. Who has the index outermost is stated and never chosen by the engine.
 *
 * @param stature Metres, of both people.
 * @param first Whose index lies outermost, on the side of the thumbs.
 */
export function createLacedHands(stature: number, first: "a" | "b"): IAutoMovieStaging {
  const h: number = stature;
  const floor: IAutoMovieFrameReference = onBody("ground", "floor");
  const people = [{ body: "a", under: floor }, { body: "b", under: offsetFrom(floor, { x: 0.371 * h, y: 0, z: 0 }) }] as const;
  // Half the distance between two digits of one hand, from the web of `a` to that of `b` along the thumbs.
  const aside: number = (first === "a" ? -1 : 1) * 0.006 * h;
  const clasped: IAutoMovieDirections = { z: { type: "held", value: aside }, turnX: within(10), turnY: within(10), turnZ: within(10) };
  const row = laceDigits(first);
  const open = { type: "open" } as const;
  const gap = (id: string, from: IAutoMovieInstantReference, to: IAutoMovieInstantReference): readonly IAutoMovieStagingGoal[] =>
    row.map(({ digit, before, after }) => ({
      type: "goal", id: `${id}-${digit.links[0].body}${digit.name}`, location: TRIAL_LOCATION, when: spanOf(from, to), by: [digit.spread, ...digit.bends],
      aim: {
        type: "frame", frame: meanOf(digit), in: meanOf(...[before, after].filter((one) => one !== undefined)),
        hold: {
          x: open, y: open, turnX: open, turnY: open, turnZ: open,
          // +Z runs toward the thumb. The two outermost digits lie at least the thickness of one beyond their only neighbour.
          z: before === undefined ? { type: "bounded", least: 0.008 * h } : after === undefined ? { type: "bounded", most: -0.008 * h } : { type: "held", value: 0 },
        },
      },
    }));
  return {
    ...TRIAL_SETTING, id: `laced-hands-${first}`, end: atMoment("end"),
    bodies: [
      placeGround(),
      ...people.map(({ body, under }) => placeBody(body, createPersonHandsRig(h, 22.9 * h ** 2), {
        in: under, place: { position: { x: 0, y: 0.53 * h, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      })),
    ],
    statements: [
      ...Object.entries(SECONDS).map(([id, second]) => momentAt(id, second)),
      ...people.flatMap(({ body, under }) => standFeet(h, 0, { prefix: `${body}-`, body, under })),
      {
        type: "goal", id: "nears", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("entered") }, approach: { from: atMoment("begin") },
        aim: {
          type: "frame", in: onBody("a", "leftWeb"), frame: facingInto(onBody("b", "rightWeb")),
          hold: { ...clasped, y: { type: "held", value: 0.045 * h } },
        },
      },
      {
        type: "relation", id: "clasp", location: TRIAL_LOCATION, during: spanOf(atMoment("touch"), atMoment("apart")), meet: "frames",
        a: onBody("a", "leftWeb"), b: facingInto(onBody("b", "rightWeb")), hold: clasped,
        begin: { over: 0, approach: { from: atMoment("entered") } }, end: { over: 0 },
      },
      {
        // The palm of `a` looks back, so that of `b` looks ahead and both thumbs point to `a`.
        type: "goal", id: "looksBack", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("touch") },
        aim: {
          type: "measure", within: { least: 0, most: 30 },
          measure: { type: "angle", a: TRIAL_WORLD, axisA: { x: 0, y: 0, z: -1 }, b: onBody("a", "leftWeb"), axisB: { x: 0, y: 1, z: 0 } },
        },
      },
      ...gap("enters", atMoment("entered"), atMoment("touch")),
      ...gap("leaves", atMoment("loose"), atMoment("apart")),
      ...row.flatMap(({ digit }) => {
        const [{ body }] = digit.links;
        const facing = HANDS.find((hand) => hand.body === body) ?? HANDS[0];
        return [
          ...openDigit(`${body}-opens${digit.name}`, digit, atMoment("entered")),
          ...closeOn(
            `${body}-closes${digit.name}`, digit, { bodies: [facing.other], only: [{ body: facing.other, part: `${facing.opposite}Hand` }], carried: false },
            spanOf(atMoment("grip"), atMoment("loose", -0.35)),
          ),
          ...openDigit(`${body}-loosens${digit.name}`, digit, atMoment("loose")),
        ];
      }),
      ...HANDS.flatMap(({ body, side }) => [
        ...standUpright(`${body}-`, atMoment("touch"), body, floor),
        ...poseArm(`${body}-offers`, atMoment("touch"), body, side, { elbow: 20, outward: 10 }),
        ...hangArm(`${body}-hangs`, atMoment("end"), body, side),
      ]),
      {
        type: "meeting", id: "skin", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")),
        a: handOf("a", "left"), b: handOf("b", "right"), law: { type: "solid", depth: 0.003 },
      },
      askBalance("a", "b"),
    ],
  };
}
