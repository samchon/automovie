import type {
  IAutoMovieQuaternion,
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { askBalance } from "./askBalance";
import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createBlockRig } from "./createBlockRig";
import { createPersonRig } from "./createPersonRig";
import { goalOnValue } from "./goalOnValue";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { spanOf } from "./spanOf";
import { standFeet } from "./standFeet";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_SIDES } from "./TRIAL_SIDES";
import { TRIAL_WORLD } from "./TRIAL_WORLD";
import type { TrialSide } from "./TrialSide";
import type { TrialVariant } from "./TrialVariant";

/** On each side of the box +Y points outward and +Z up, as a palm there has its thumb. */
const OUTWARD: Readonly<Record<TrialSide, IAutoMovieQuaternion>> = {
  left: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 },
  right: { x: -0.5, y: 0.5, z: 0.5, w: 0.5 },
};

/**
 * A person who stands lifts a box by half a metre between both palms.
 *
 * The upright trunk, the bent elbows and the arms held 15 degrees outward are test
 * data and no claim about nature.
 */
export function createPersonHold(stature: number, mass: number, variant: TrialVariant): IAutoMovieStaging {
  const h: number = stature;
  const low: IAutoMovieVector3 = { x: 0, y: 0.55 * h, z: 0.2 * h };
  const half: IAutoMovieVector3 = { x: 0.2, y: 0.125, z: 0.15 };
  const upright = (at: "rise" | "top"): readonly IAutoMovieStagingGoal[] => [
    goalOnValue({ id: `${at}Waist`, at: atMoment(at), body: "person", of: "waist", axis: "bend", value: 0, spread: 5 }),
    goalOnValue({ id: `${at}Chest`, at: atMoment(at), body: "person", of: "chestJoint", axis: "bend", value: 0, spread: 5 }),
    ...TRIAL_SIDES.map(({ side, sign }) => goalOnValue({
      id: `${at}${side}Arm`, at: atMoment(at), body: "person", of: `${side}Shoulder`, axis: "y", value: -15 * sign, spread: 10,
    })),
  ];
  return {
    ...TRIAL_SETTING, id: "person-hold", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("person", createPersonRig(h, mass), { place: { position: { x: 0, y: 0.53 * h, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      placeBody("box", createBlockRig({
        id: "box", half, mass: 5,
        sites: TRIAL_SIDES.map(({ side, sign }) => ({
          id: side, frame: { position: { x: sign * half.x, y: 0, z: 0 }, rotation: OUTWARD[side] }, patch: { x: half.z, z: half.y },
        })),
      }), { place: { position: low, rotation: TRIAL_ORIGIN.rotation } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("rise", 0.5), momentAt("top", 2.5), momentAt("end", 3),
      ...standFeet(h),
      ...TRIAL_SIDES.map(({ side }) => meetAt(
        `${side}Holds`, spanOf(atMoment("begin")), onBody("box", side), onBody("person", `${side}Palm`),
        { lead: 1, hold: { turnY: { type: "bounded", least: -45, most: 45 } } },
      )),
      {
        type: "path", id: "lift", location: TRIAL_LOCATION, during: spanOf(atMoment("rise"), atMoment("top")), pace: { type: "eased" },
        course: {
          type: "points", frame: onBody("box"), in: TRIAL_WORLD, attitude: { type: "free" },
          points: [{ place: low }, { place: { ...low, y: low.y + 0.5 } }],
        },
      },
      {
        type: "goal", id: "level", location: TRIAL_LOCATION, rank: 100, when: spanOf(atMoment("begin")),
        aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("box"), hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } } },
      },
      ...upright("rise"), ...upright("top"),
      askBalance("person", "box"),
      ...(variant === "bare" ? [] : [baseOf("carrying", "person", spanOf(atMoment("begin")), [
        { at: atMoment("begin"), values: TRIAL_SIDES.map(({ side }) => ({ of: `${side}Elbow`, axis: "bend", value: 90 })) },
        ...["rise", "top"].map((at) => ({
          at: atMoment(at),
          values: [
            { of: "waist", axis: "bend", value: 0 }, { of: "chestJoint", axis: "bend", value: 0 },
            ...TRIAL_SIDES.map(({ side, sign }) => ({ of: `${side}Shoulder`, axis: "y", value: -15 * sign })),
          ],
        })),
      ])]),
    ],
  };
}
