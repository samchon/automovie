import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { IAutoMovieMotionHumanBearing } from "@automovie/interface";

import { AutoMovieMotionHumanEmergency as Emergency } from "../../../templates/interaction/social/AutoMovieMotionHumanEmergency";
import { actPromises as See } from "../internal/actPromises";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { ONE, withPartner, world } = socialActCase;

/**
 * A casualty is carried over the shoulders of one rescuer or on the clasped hands of two,
 * and dragged away by the underarms with the heels on the floor.
 */
export function rescueFeatures(): readonly IMotionFeatureCase[] {
  return [
    carried("social-rescue-over-shoulder", {
      style: "firemanCarry",
      carry: { ...LOAD, partners: { bearer: "a", borne: "b" }, key: OVER_SHOULDER },
    }, [...ONE, { subject: "b", body: "f-small", at: { x: 0, y: 0, z: 0.55 }, yaw: 180 }], [
      See.meets(["b", "abdomen"], ["a", "yoke"], CARRIED), See.holds("a", "rightHand", "b", CARRIED),
      // The body lies across the shoulders, the head and the seat on either side of the bearer.
      See.past(["b", "seat"], See.joint("b", "head"), See.UP, See.at(MIDDLE), -LEVEL),
      See.past(See.joint("b", "head"), ["b", "seat"], See.UP, See.at(MIDDLE), -LEVEL),
    ]),
    carried("social-rescue-two-person-seat", {
      style: "twoPersonSeatCarry",
      carry: {
        ...LOAD, partners: { bearer: "a", second: "c", borne: "b" },
        key: { ...SEAT, turn: 90, holds: [UNDER("second", "wristRight"), BEHIND] },
        secondKey: { ...SEAT, turn: -90, holds: [BEHIND, UNDER("bearer", "wristLeft")] },
      },
    }, [
      // The two bearers stand at the sides of the casualty and face each other.
      { subject: "a", body: "m-average", at: { x: 0.4, y: 0, z: 0 }, yaw: -90 },
      { subject: "b", body: "f-small" },
      { subject: "c", body: "m-average", at: { x: -0.4, y: 0, z: 0 }, yaw: 90 },
    ], [
      See.holds("a", "leftHand", "c", CARRIED), See.holds("c", "rightHand", "a", CARRIED),
      See.holds("a", "rightHand", "b", CARRIED), See.holds("c", "leftHand", "b", CARRIED),
      // The casualty sits: the thighs are level ahead of the hips and the trunk is upright.
      See.past(See.joint("b", "leftLowerLeg"), See.joint("b", "hips"), AHEAD, CARRIED, 0.2),
      See.past(See.joint("b", "neck"), See.joint("b", "hips"), See.UP, CARRIED, 0.3),
    ]),
    socialActCase({
      name: "social-rescue-drag",
      // The casualty stands with the back to the rescuer, who walks backward.
      performers: withPartner(0, 0.35, 0), order: ["drag", "release"],
      tracks: [["a", "act", () => drag()[0]!], ["b", "act", () => drag()[1]!]],
      seen: [
        See.arrives("a", 0, -DRAGGED, See.at("release")),
        See.holds("a", "leftHand", "b", DRAGGING), See.holds("a", "rightHand", "b", DRAGGING),
        // The casualty comes along as far, leaning back, with both heels trailing on the floor.
        {
          type: "travel", point: See.joint("b", "hips"), along: { x: 0, y: 0, z: -1 }, from: See.event("drag"),
          to: See.event("release"), minimum: DRAGGED * 0.8,
        },
        See.leansTo("b", { x: 0, y: 0, z: -1 }, DRAGGING),
        ...(["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
          See.past(See.joint("b", `${side}Foot`), See.joint("b", "hips"), AHEAD, See.at(See.between("drag", "release", 0.5)), 0.15),
          // A foot that steps along would leave the floor.
          {
            type: "height", subject: "b", bones: [`${side}Foot`], during: DRAGGING,
            minimum: -Tolerance.FILM_RIGID, maximum: Tolerance.FILM_SITE,
          },
        ]),
      ],
    }),
  ];
}

const CARRIED = See.during("held", "setDown");
const MIDDLE = See.between("held", "setDown", 0.5);
const DRAGGING = See.during("drag", "release");
const AHEAD = { x: 0, y: 0, z: 1 } as const;

/** Metres the head and the seat of a body that lies across the shoulders may differ in height. */
const LEVEL = 0.35;

/** Metres the casualty is dragged. */
const DRAGGED = 1.5;

/** Seconds of the lift, the carry and the set-down. */
const LOAD = { lift: 1, hold: 2, setDown: 0.8 } as const;

/** Across the shoulders, face down, the right wrist in the bearer's right hand. */
const OVER_SHOULDER: IAutoMovieMotionHumanBearing.ICoupleKey = {
  rests: "abdomen", on: "yoke", turn: 90, pitch: 85, legs: [20, 20, 0],
  arms: [null, [90, 0, 0]], clings: [null, null],
  holds: [null, { grips: { type: "borne", region: "wristRight" } }],
};

/** Sitting on clasped hands with an arm round the neck of each bearer. */
const SEAT = {
  pitch: 0, legs: [90, 90, 0], clings: ["shoulderLeft", "shoulderRight"],
} as const satisfies Omit<IAutoMovieMotionHumanBearing.ICoupleKey, "turn" | "holds">;

/** The arm behind the casualty's back. */
const BEHIND: IAutoMovieMotionHumanBearing.ICoupleHold = { grips: { type: "borne", region: "upperBack" } };

/** The hand that takes the other bearer's wrist under the casualty's seat. */
const UNDER = (
  role: "bearer" | "second", region: "wristLeft" | "wristRight",
): IAutoMovieMotionHumanBearing.ICoupleHold => ({ grips: { type: "bearer", role, region, at: "seat" } });

/** One rescue whose casualty is off the floor from the lift to the set-down and stands afterwards. */
function carried(
  name: string, rescue: Emergency.ICarriedRescue, performers: readonly IMotionFeatureCase.IPerformer[],
  seen: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  const { bearer, borne, second } = rescue.carry.partners;
  return socialActCase({
    name, performers, order: ["held", "setDown"],
    tracks: [bearer, borne, ...(second === undefined ? [] : [second])]
      .map((who, i): socialActCase.Track => [who, "act", () => Emergency.rescueCarry(rescue)[i]!]),
    seen: [See.flies(borne, CARRIED), See.lands(borne, See.at("end")), ...seen],
  });
}

function drag(): ReturnType<typeof Emergency.rescueCarry> {
  return Emergency.rescueCarry({
    style: "underarmDrag", approach: 0.7, hold: 3, withdraw: 0.6,
    rescuer: { performer: "a", action: "act" },
    casualty: { performer: "b", action: "act" },
    sites: { left: "ribsLeft", right: "ribsRight" },
    route: { target: world(0, 0, -DRAGGED), facing: "entry" },
    leanDegrees: 15,
  });
}
