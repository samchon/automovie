import type { IAutoMovieMotionFrameTarget, IAutoMovieMotionHumanSupport } from "@automovie/interface";
import { AutoMovieMotionHumanPropActs } from "@automovie/motions";

import { galleryGestureStroke } from "../../motions/package/galleryGestureStroke";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, counter, object, person, scene, to }: typeof SceneBuild = SceneBuild;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

function lookAt(x: number, y: number, z: number, hold = 0.6) {
  return { target: world(x, y, z), rise: 0.3, hold, fall: 0.3 };
}

const NECK_ORBIT = {
  enter: { duration: 0.35, angles: { head: [10, 12, 0] as const } },
  peak: { duration: 0.35, angles: { head: [-8, 0, 0] as const } },
  leave: { duration: 0.4, peak: 0.2, angles: { head: [10, -12, 0] as const } },
};

/** The floor below the counter's edge where the right hand's mug lands. */
const FLOOR_RIGHT: IAutoMovieMotionFrameTarget = world(-0.2, 0, 0.3);

/** The floor below the counter's edge where the left hand's mug lands. */
const FLOOR_LEFT: IAutoMovieMotionFrameTarget = world(0.2, 0, 0.3);

/** A support stance on both feet. */
const FEET: IAutoMovieMotionHumanSupport.IStance = {
  contacts: [
    { part: "leftFoot", kind: "bear" },
    { part: "rightFoot", kind: "bear" },
  ],
};

/** A support stance on both feet and both palms. */
const FEET_AND_HANDS: IAutoMovieMotionHumanSupport.IStance = {
  contacts: [
    { part: "leftFoot", kind: "bear" },
    { part: "rightFoot", kind: "bear" },
    { part: "leftHand", kind: "bear" },
    { part: "rightHand", kind: "bear" },
  ],
};

/**
 * The balance test's push instants, film seconds: each impulse lands as a
 * perturbation starts, so every take reads the same push.
 */
const PUSHES = { initial: 0.5, second: 6.5, third: 10.6 };

/**
 * Contact and force examples: bearing on the floor, pressing a fixed load,
 * releasing a held prop and absorbing an authored impulse.
 */
export const SCENES_INTERACTION: readonly IScene[] = [
  scene(
    {
      id: "hands-down-and-up",
      title: "Hands down and up",
      summary:
        "An athlete goes down onto both palms, one palm, then hands and knees, standing each time.",
      setting: "gym",
      roles: { ath: "athlete" },
      needs: [],
      view: "side",
    },
    "hands-down-and-up",
    [
      person("ath", "m1", 0, 0, 0, [
        act("support", { stances: [FEET, FEET_AND_HANDS, FEET] }),
        act("gesture", galleryGestureStroke({ kind: "rubHands" })),
        act("support", {
          stances: [
            FEET,
            {
              contacts: [
                { part: "leftFoot", kind: "bear" },
                { part: "rightFoot", kind: "bear" },
                { part: "rightHand", kind: "bear" },
              ],
            },
            FEET,
          ],
        }),
        act("selfAction", {
          kind: "neckRoll",
          approach: 0.25,
          settle: 0.2,
          recover: 0.25,
          orbits: [NECK_ORBIT],
        }),
        act("support", {
          stances: [
            FEET,
            {
              contacts: [
                { part: "leftKnee", kind: "bear" },
                { part: "rightKnee", kind: "bear" },
                { part: "leftHand", kind: "bear" },
                { part: "rightHand", kind: "bear" },
              ],
            },
            FEET,
          ],
        }),
        act("gesture", galleryGestureStroke({ kind: "nod" })),
      ]),
    ],
  ),
  scene(
    {
      id: "stuck-sled",
      title: "A sled that will not move",
      summary:
        "An athlete pushes a sled harder and harder, then pulls it, but it never moves.",
      setting: "gym",
      roles: { ath: "athlete" },
      needs: [],
      view: "side",
    },
    "stuck-sled",
    [
      person("ath", "m1", 0, 0, 0, [
        act("pushPull", {
          prop: "sled",
          way: "push",
          left: "left",
          right: "right",
          force: AutoMovieMotionHumanPropActs.FORCES.LIGHT,
          moves: false,
          set: 0.45,
          recover: 0.45,
          duration: 2,
        }, { anchor: "push-light" }),
        act("selfAction", {
          kind: "neckRoll",
          approach: 0.25,
          settle: 0.2,
          recover: 0.25,
          orbits: [NECK_ORBIT],
        }),
        act("pushPull", {
          prop: "sled",
          way: "push",
          left: "left",
          right: "right",
          // 400.5 N exceeds the other published body's 0.6-body-weight traction.
          force: AutoMovieMotionHumanPropActs.FORCES.MODERATE,
          moves: false,
          set: 0.45,
          recover: 0.45,
          duration: 2,
        }, { anchor: "push-firm" }),
        act("gesture", galleryGestureStroke({ kind: "shakeHead" })),
        // Reach the far sides of the poles from a closer standing mark.
        act("walk", { to: to(0, 0.08) }),
        act("pushPull", {
          prop: "sled",
          way: "pull",
          left: "left",
          right: "right",
          force: AutoMovieMotionHumanPropActs.FORCES.LIGHT,
          moves: false,
          set: 0.45,
          recover: 0.45,
          duration: 2,
        }, { anchor: "pull-light" }),
        act("rest", { left: "hip", right: "hip", hold: 1.6, approach: 0.35 }),
        act("look", lookAt(0, 0.5, 0.2, 1.0)),
        act("gesture", galleryGestureStroke({ kind: "shrug" })),
      ]),
    ],
    [{
      ...object("sled", "createSled", undefined, 0, 0.2, 0, 0, {
        spacing: 0.5, base: 0.1, hand: 0.12, pole: 0.04, poleMass: 2.3,
      }),
      fixed: true,
    }],
  ),
  scene(
    {
      id: "trailing-sled",
      title: "Dragging a sled",
      summary: "An athlete takes the poles behind her, pulls the sled along the floor and lets go.",
      setting: "gym",
      roles: { ath: "athlete" },
      needs: [],
      view: "side",
    },
    "trailing-sled",
    [
      person("ath", "f1", 0, 0, 0, [
        act("pushPull", {
          prop: "sled",
          way: "drag",
          left: "right",
          right: "left",
          force: AutoMovieMotionHumanPropActs.FORCES.LIGHT,
          set: 0.45,
          recover: 0.45,
          steps: { lead: "right", length: 0.55, period: 0.55, swing: 0.4, lift: 0.06 },
          to: to(0, 1.3),
        }, { anchor: "drag" }),
        act("stand", { hold: 0.6 }),
      ]),
    ],
    [object("sled", "createSled", undefined, 0, -0.22, 180, 0, {
      model: "Slice", spacing: 0.45, base: 0.1, hand: 0.12, pole: 0.04, poleMass: 2.3,
    })],
  ),
  scene(
    {
      id: "letting-go",
      title: "Letting go",
      summary:
        "A guest drops one mug, shrugs, drops a second and covers her face.",
      setting: "everyday",
      roles: { gst: "guest" },
      needs: [],
    },
    "letting-go",
    [
      person("gst", "f1", 0, 0, 0, [
        act("pickUp", { prop: "mug", handle: "handle", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act(
          "stand",
          { hold: 1 },
          { over: [act("release", { prop: "mug", hand: "right", before: 0.2, after: 0.3 })] },
        ),
        act("look", { target: FLOOR_RIGHT, rise: 0.3, hold: 0.6, fall: 0.3 }),
        act("dontKnow"),
        act("pickUp", { prop: "mug2", handle: "handle", hand: "left", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
        act(
          "stand",
          { hold: 1 },
          { over: [act("release", { prop: "mug2", hand: "left", before: 0.2, after: 0.3 })] },
        ),
        act("look", { target: FLOOR_LEFT, rise: 0.3, hold: 0.6, fall: 0.3 }),
        act("touch", {
          approach: 0.35,
          hold: 0.5,
          withdraw: 0.35,
          hands: [{ side: "right", surface: "palm", target: { type: "site", site: "forehead" } }],
        }),
        act("crouch", {
          depth: { type: "knee", degrees: 75 },
          pitch: 18,
          descend: 0.45,
          hold: 1,
          ascend: 0.45,
        }),
        act("stand", { hold: 0.5 }),
      ]),
    ],
    [
      ...counter("counter", "mug", "createDrinkware", "mug", 0, 0, {
        wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31,
      }),
      object(
        "mug2",
        "createDrinkware",
        "mug",
        0.18,
        0.3,
        0,
        SceneBuild.COUNTER_TOP,
        { wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31 },
      ),
    ],
  ),
  scene(
    {
      id: "balance-impulse",
      title: "Three pushes",
      summary:
        "A participant takes pushes from behind, the side and the front, and steps back to his mark.",
      setting: "gym",
      roles: { bal: "participant" },
      needs: [],
      view: "side",
    },
    "balance-impulse",
    [
      person("bal", "m1", 0, 0, 0, [
        act("stand", { hold: 0.5 }, { anchor: "bi-start" }),
        act("perturb"),
        act("look", lookAt(0, 1.5, -1.5, 0.6)),
        act("gesture", galleryGestureStroke({ kind: "squareShoulders" })),
        act("stand", { hold: 3 }),
        act(
          "perturb",
          {},
          { sync: { of: "bi-start", event: "start", offset: PUSHES.second } },
        ),
        act("look", lookAt(1.5, 1.5, 0, 0.8)),
        act("stand", { hold: 3 }),
        act(
          "perturb",
          {},
          { sync: { of: "bi-start", event: "start", offset: PUSHES.third } },
        ),
        act("walk", { to: to(0, 0.35) }),
        act("gesture", galleryGestureStroke({ kind: "nod" })),
      ]),
    ],
    [],
    [],
    [
      {
        kind: "impulse",
        subject: "bal",
        at: { type: "region", region: "sternum" },
        time: PUSHES.initial,
        impulse: { x: 0, y: 0, z: 3 },
      },
      {
        kind: "impulse",
        subject: "bal",
        at: { type: "region", region: "sternum" },
        time: PUSHES.second,
        impulse: { x: -6, y: 0, z: 0 },
      },
      {
        kind: "impulse",
        subject: "bal",
        at: { type: "region", region: "sternum" },
        time: PUSHES.third,
        impulse: { x: 0, y: 0, z: -24 },
      },
    ],
  ),
];
