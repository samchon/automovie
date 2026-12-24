import type {
  IAutoMovieFrameOffset,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createPersonRig } from "./createPersonRig";
import { goalOnPlace } from "./goalOnPlace";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { spanOf } from "./spanOf";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

/** Seconds from the begin of the act to the contact. */
const CONTACT: number = 0.667;

/**
 * The movement of each joint: seconds before the contact at which it begins,
 * degrees where it starts, turns and meets, and the share of the movement that is
 * done at the contact.
 *
 * @reference VencesBrito and others 2011, J Electromyogr Kinesiol 21:1023, 18 trained
 *   people: seconds and angles of arm and elbow in a straight punch of karate.
 * @reference Wan and Liu 2026, PMC13285485, 17 boxers: the whole time of the punch and the turn of the
 *   trunk by 73 degrees, from which its seconds are computed. Here the trunk turns by
 *   40, because the plain person cannot turn further than 45. The starts are test
 *   data.
 */
const WAYS = [
  { of: "waist", axis: "turn", begins: 0.413, start: -25, turn: -40, at: 0, share: 0.745 },
  { of: "rightShoulder", axis: "x", begins: 0.237, start: 0, turn: -33, at: 33, share: 0.634 },
  { of: "rightShoulder", axis: "twist", begins: 0.161, start: 0, turn: 6, at: -12, share: 0.671 },
  { of: "rightElbow", axis: "bend", begins: 0.112, start: 120, turn: 132, at: 75, share: 0.675 },
] as const;

/**
 * A standing person drives the right fist to a place in the air, from two stated
 * footholds.
 *
 * It asks where a body stands whose foothold is not that of its base. No speed is
 * asked for: the base has one, and this declaration reads places alone.
 *
 * @param forward Metres by which the front foothold is moved toward the target.
 */
export function createPersonStrike(stature: number, mass: number, forward: number): IAutoMovieStaging {
  const h: number = stature;
  const foothold = (x: number, z: number): IAutoMovieFrameOffset => offsetFrom(onBody("ground", "floor"), { x, y: 0, z });
  const front: IAutoMovieFrameOffset = foothold(0.06 * h, 0.2 * h + forward);
  const rear: IAutoMovieFrameOffset = foothold(-0.06 * h, -0.15 * h);
  const spread = { type: "bounded", least: -0.05, most: 0.05 } as const;
  return {
    ...TRIAL_SETTING, id: "person-strike", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("person", createPersonRig(h, mass), {
        place: { position: { x: 0, y: 0.48 * h, z: 0.025 * h }, rotation: TRIAL_ORIGIN.rotation },
        values: [
          ...WAYS.map(({ of, axis, start }) => ({ of, axis, value: start })),
          { of: "leftShoulder", axis: "x", value: 40 }, { of: "leftElbow", axis: "bend", value: 120 },
        ],
      }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("contact", CONTACT), momentAt("end", CONTACT + 0.3),
      meetAt("frontStands", spanOf(atMoment("begin")), front, onBody("person", "leftToes")),
      meetAt("rearStands", spanOf(atMoment("begin")), rear, onBody("person", "rightToes")),
      goalOnPlace("meets", atMoment("contact"), onBody("person", "rightKnuckles"), { x: -0.129 * h, y: 0.7 * h, z: 0.32 * h }),
      {
        type: "goal", id: "hips", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("contact") },
        aim: {
          type: "frame", frame: onBody("person"),
          in: { type: "between", members: [{ frame: front, weight: 1 }, { frame: rear, weight: 1 }] },
          hold: { x: spread, y: { type: "open" }, z: spread, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        },
      },
      {
        type: "goal", id: "faces", location: TRIAL_LOCATION, when: { type: "moment", at: atMoment("contact") },
        aim: {
          type: "measure", within: { least: -8, most: 8 },
          measure: {
            type: "angle", a: TRIAL_WORLD, axisA: { x: 0, y: 0, z: 1 }, b: onBody("person", "chest"), axisB: { x: 0, y: 0, z: 1 },
            about: { x: 0, y: 1, z: 0 },
          },
        },
      },
      ...WAYS.map(({ of, axis, begins, turn, at, share }): IAutoMovieStagingStatement => baseOf(
        `${of}-${axis}`, "person", spanOf(atMoment("begin")),
        [{ at: atMoment("contact", -begins), values: [{ of, axis, value: turn }] }, { at: atMoment("contact"), values: [{ of, axis, value: at }] }],
        { pace: { type: "eased", passes: share }, ramp: CONTACT - begins },
      )),
    ],
  };
}
