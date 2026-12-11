import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { FIST_PUMP } from "./FIST_PUMP";
import { SceneBuild } from "./SceneBuild";
import { TAKE_OFF } from "./TAKE_OFF";

const { act, at, object, person, scene, to }: typeof SceneBuild = SceneBuild;

/**
 * Leg day's plyo box, its footprint centred on (`x`, `z`): placed with these
 * dimensions, and the box jump lands on the top at the same height, so the
 * feet meet the solid the visitor sees.
 */
const BOX: { x: number; z: number; height: number; side: number } = {
  x: 0.8,
  z: 0.8,
  height: 0.508,
  side: 0.61,
};

/**
 * A hand's place on a pull-up bar: the bar's own site carried `along` metres
 * down the bar's length, its local +X.
 */
function grip(
  bar: string,
  along: number,
): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite & { entity: string }> {
  return {
    type: "offset",
    of: { type: "site", entity: bar, site: "bar" },
    transform: {
      position: { x: along, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

/** The gym scenes of the lexicon's gym, workout and carry rows: free weights, barbell lifts, legs, push-ups, the mat, the bar, cardio, a sled and a cool-down. */
export const SCENES_WORKOUT: readonly IScene[] = [
  scene(
    {
      id: "dumbbell-corner",
      title: "Dumbbell corner",
      summary:
        "Three people work mimed dumbbells: curls and extensions, raises, shrugs and rows.",
      setting: "gym",
      roles: { ann: "member", bud: "member", cid: "member" },
      needs: [],
    },
    "dumbbell-corner",
    [
      person("ann", "f1", -1.8, 0, 0, [
        act("workout", { kind: "curl", count: 2 }),
        act("fanSelf"),
        act("workout", { kind: "tricepsExtension", count: 2 }),
      ]),
      person("bud", "m1", 0, 0, 0, [
        act("workout", { kind: "lateralRaise", count: 2 }),
        act("selfAction", { kind: "shoulderRoll" }),
        act("workout", { kind: "frontRaise", count: 2 }),
      ]),
      person("cid", "m2", 1.8, 0, 0, [
        act("workout", { kind: "shrug", count: 3 }),
        act("workout", { kind: "bentOverRow", count: 2 }),
        act("selfAction", { kind: "neckRoll" }),
      ]),
    ],
  ),
  scene(
    {
      id: "barbell-platform",
      title: "Barbell platform",
      summary:
        "Four lifters run squats, hinges, a clean and a snatch, and presses.",
      setting: "gym",
      roles: { dax: "lifter", eva: "lifter", fox: "lifter", gia: "lifter" },
      needs: [],
      refusedUntil: 4926,
      skill: "elite",
    },
    "barbell-platform",
    [
      person("dax", "m2", -2.4, 0, 0, [
        act("workout", { kind: "frontSquat", count: 2 }),
        act("workout", { kind: "gobletSquat", count: 2 }),
      ]),
      person("eva", "f1", -0.8, 0, 0, [
        act("workout", { kind: "romanianDeadlift", count: 2 }),
        act("workout", { kind: "goodMorning", count: 2 }),
      ]),
      person("fox", "m1", 0.8, 0, 0, [
        act("workout", { kind: "powerClean", count: 1 }),
        act("selfAction", { kind: "shoulderRoll", count: 1 }),
        act("workout", { kind: "snatch", count: 1 }),
        act("gesture", { kind: "fistPump", count: 1, pump: FIST_PUMP }),
      ]),
      person("gia", "f2", 2.4, 0, 0, [
        act("workout", { kind: "overheadPress", count: 2 }),
        act("benchPress", {
          count: 2,
          on: { prop: "bench", affordance: "surface" },
        }),
      ]),
    ],
    [object("bench", "createBench", "flat", 2.4, 0.9, 0)],
  ),
  scene(
    {
      id: "leg-day",
      title: "Leg day",
      summary:
        "Four people train legs: squats, a wall sit, step-ups, a box jump, hip thrusts and lunges.",
      setting: "gym",
      roles: { hap: "member", ike: "member", jem: "member", kai: "member" },
      needs: [],
    },
    "leg-day",
    [
      person("hap", "m1", -2.4, 0, 0, [
        act("exercise", { kind: "splitSquat", count: 2 }),
        act("workout", {
          kind: "wallSit",
          hold: 1.5,
          on: { kind: "prop", subject: "wall", point: "face" },
        }),
        act("drillDrill", { kind: "quadStretch", hold: 0.5 }),
      ]),
      person("ike", "f2", -0.8, 0, 0, [
        act("workout", { kind: "calfRaise", count: 3 }),
        act("drillDrill", { kind: "squat", count: 3 }),
      ]),
      person("jem", "m2", 0.8, 0, 0, [
        act("exercise", {
          kind: "stepUp",
          count: 3,
          on: { kind: "prop", subject: "box", point: "surface" },
        }),
        act("exercise", {
          kind: "highKnees",
          count: 4,
          tempo: {
            eccentricDuration: 0.35,
            bottomPauseDuration: 0,
            concentricDuration: 0.35,
          },
        }),
        act("stand", { hold: 0.3 }),
        // The box jump: up over the box's top and down onto it, the root
        // rising 0.1 m past the 0.508 m top, at `TAKE_OFF`'s timing.
        act("aerialJump", {
          apex: 0.6,
          push: TAKE_OFF.push,
          to: { type: "site", entity: "box", site: "surface" },
        }),
        act("land", { recover: TAKE_OFF.recover }),
      ]),
      person("kai", "f1", 2.4, 0, 0, [
        act("hipThrust", {
          count: 2,
          on: { kind: "prop", subject: "bench", point: "edge" },
          enter: 1.5,
          rise: 0.8,
          lower: 0.9,
          recover: 1.5,
          loweredAngle: 30,
          hold: 0.3,
        }),
        act("exercise", {
          kind: "lunge",
          count: 2,
          tempo: {
            eccentricDuration: 1.5,
            bottomPauseDuration: 0,
            concentricDuration: 1,
          },
        }),
      ]),
    ],
    [
      object("box", "createPlyoBox", "wood", BOX.x, BOX.z, 0, 0, {
        height: BOX.height,
        width: BOX.side,
        depth: BOX.side,
      }),
      { ...object("bench", "createBench", "flat", 2.4, -0.6, 270), fixed: true },
      { ...object("wall", "createWall", "full", -2.4, -0.6), fixed: true },
    ],
  ),
  scene(
    {
      id: "push-up-ladder",
      title: "Body-weight circuit",
      summary:
        "Four people train with body weight: push-up variations, a plank, burpees and high knees.",
      setting: "gym",
      roles: { lia: "member", mo: "member", nat: "member", oz: "member" },
      needs: [],
      // Oz's burpees have no public template until #4924.
      refusedUntil: 4924,
    },
    "push-up-ladder",
    [
      person("lia", "f1", -2.4, 0, 0, [
        act("pushUp", { count: 2 }),
        act("pushUp", { count: 1, variant: "wide" }),
        act("selfAction", { kind: "shoulderRoll" }),
      ]),
      person("mo", "m1", -0.8, 0, 0, [
        act("pushUp", {
          count: 2,
          variant: "incline",
          on: { kind: "prop", subject: "bench", point: "surface" },
        }),
        // A decline set steps back into the floor plank and lifts its toes
        // onto the second bench, 1 m behind where Mo stands.
        act("pushUp", {
          count: 1,
          variant: "decline",
          on: { kind: "prop", subject: "backBench", point: "surface" },
        }),
        act("drillDrill", { kind: "shoulderStretch", hold: 0.3 }),
      ]),
      person("nat", "f2", 0.8, 0, 0, [
        act("pushUp", { count: 1, variant: "pike" }),
        act("plank", { hold: 2 }),
        act("selfAction", { kind: "neckRoll", count: 3 }),
      ]),
      person("oz", "m2", 2.4, 0, 0, [
        act("exercise", {
          kind: "highKnees",
          count: 4,
          tempo: {
            eccentricDuration: 0.35,
            bottomPauseDuration: 0,
            concentricDuration: 0.35,
          },
        }),
        act("burpee", { count: 4 }),
        act("rest", { left: "hip", right: "hip", hold: 1.2 }),
        act("exercise", {
          kind: "highKnees",
          count: 4,
          tempo: {
            eccentricDuration: 0.35,
            bottomPauseDuration: 0,
            concentricDuration: 0.35,
          },
        }),
      ]),
    ],
    [
      object("bench", "createBench", "flat", -0.8, 1.1, 90),
      object("backBench", "createBench", "flat", -0.8, -1, 90),
    ],
  ),
  scene(
    {
      id: "mat-work",
      title: "Mat work",
      summary:
        "Three people work the floor: sit-ups, crunches and twists, a bear crawl and an inchworm.",
      setting: "gym",
      roles: { pam: "member", quin: "member", rio: "member" },
      needs: [],
    },
    "mat-work",
    [
      person("pam", "f1", -1.5, 0, 0, [
        act("sitUp", { count: 2 }),
        act("lyingLegRaise", { count: 1 }),
      ]),
      person("quin", "m1", 0, 0, 0, [
        act("bicycleCrunch", { count: 4 }),
        act("russianTwist", { count: 2, hold: 0.2 }),
      ]),
      person("rio", "m2", 1.5, -1, 0, [
        act("bearCrawl", { count: 2 }),
        act("inchworm", { count: 1 }),
      ]),
    ],
  ),
  scene(
    {
      id: "bar-work",
      title: "Bar work",
      summary:
        "Two people at the pull-up bars: a dead hang and chin-ups, hanging knee raises and swings.",
      setting: "gym",
      roles: { sol: "member", tai: "member" },
      needs: [],
    },
    "bar-work",
    [
      person("sol", "m1", -0.8, 0, 0, [
        // The dead hang takes the bar a shoulder's width apart, a quarter
        // metre either side of its middle along the bar.
        act("deadHang", {
          left: grip("barS", 0.25),
          right: grip("barS", -0.25),
          approach: 0.8,
          hold: 1,
        }),
        // A chin-up is the pull-up on the underhand grip.
        act("pullUp", {
          bar: { type: "site", entity: "barS", site: "bar" },
          count: 3,
          grip: "underhand",
        }),
        act("selfAction", { kind: "shoulderRoll" }),
      ]),
      person("tai", "f1", 0.8, 0, 0, [
        act("hangingKneeRaise", {
          bar: { type: "site", entity: "barT", site: "bar" },
          count: 4,
          stay: true,
        }),
        act("barSwing", {
          count: 2,
          amplitude: 25,
          draw: 0.75,
          toward: "forward",
          holds: [
            { effector: { type: "hand", side: "left" }, target: grip("barT", 0.3), kind: "grip" },
            { effector: { type: "hand", side: "right" }, target: grip("barT", -0.3), kind: "grip" },
          ],
        }),
      ]),
    ],
    [
      { ...object("barS", "createPullUpBar", "gym", -0.8, 0), fixed: true },
      { ...object("barT", "createPullUpBar", "gym", 0.8, 0), fixed: true },
    ],
  ),
  scene(
    {
      id: "cardio-corner",
      title: "Cardio corner",
      summary:
        "Four people warm up: rowing and cycling, skipping rope, dance steps and strides.",
      setting: "gym",
      roles: { uli: "member", val: "member", wil: "member", xen: "member" },
      needs: [],
      refusedUntil: 4926,
    },
    "cardio-corner",
    [
      person("uli", "m1", -2.4, 0, 0, [
        act("rowing", { count: 2 }),
        act("cycling", {
          count: 3,
          on: { prop: "bike", affordance: "saddle" },
        }),
      ]),
      person("val", "f2", -0.8, 0, 0, [
        act("jumpRope", { count: 16 }),
        act("exercise", {
          kind: "highKnees",
          count: 4,
          tempo: {
            eccentricDuration: 0.35,
            bottomPauseDuration: 0,
            concentricDuration: 0.35,
          },
        }),
        act("jumpRope", { count: 16 }),
      ]),
      person("wil", "f1", 0.8, 0, 0, [
        act("dance", { kind: "stepTouch" }),
        act("dance", { kind: "boxStep", count: 12 }),
        act("dance", { kind: "stepTouch", count: 7, side: "left" }),
      ]),
      person("xen", "m2", 2.4, -3, 0, [
        // Strides: runs built up down the lane and back.
        act("run", { to: to(2.4, 4) }),
        act("exercise", { kind: "buttKicks", count: 4 }),
        act("run", { to: to(2.4, -3) }),
        act("aSkip", {
          count: 6,
          tempo: {
            eccentricDuration: 0.35,
            bottomPauseDuration: 0,
            concentricDuration: 0.35,
          },
        }),
      ]),
    ],
    [object("bike", "createBicycle", undefined, -2.4, 0.9)],
  ),
  scene(
    {
      id: "sled-and-carry",
      title: "Sled and carry",
      summary:
        "One athlete pushes a heavy sled up the lane; another carries a kettlebell in each hand up and back.",
      setting: "gym",
      roles: { yul: "athlete", zed: "athlete" },
      needs: [],
      view: "side",
      // A sled's 0.95 m handle tops lie about as far below and beside a
      // standing shoulder as the arm is long, so `pushPull`, which closes the
      // hands from the upright stand, cannot take them. The heavy-sled push,
      // which leans and lowers the body to the poles before it drives, has no
      // public command until #4944.
      refusedUntil: 4944,
    },
    "sled-and-carry",
    [
      // The sled stands where stuck-sled's does from its pusher.
      person("yul", "m2", -1, -2.2, 0, [
        act("sledPush", {
          sled: "sled",
          to: to(-1, 2),
          left: "left",
          right: "right",
        }),
        act("selfAction", { kind: "shoulderRoll" }),
        act("walk", { to: to(-1, -2) }),
        act("rest", { left: "hip", right: "hip", hold: 1 }),
      ]),
      // A farmer's walk, as farmers-carry lays it out: the bells stand before
      // her feet, and she sets them down before her feet on her return.
      person("zed", "f1", 1, -2, 0, [
        act("pickUp", { prop: "bellL", handle: "grip", hand: "left" }),
        act("pickUp", { prop: "bellR", handle: "grip", hand: "right" }),
        act(
          "walk",
          { to: to(1, 2), stride: 0.85 },
          { over: [act("carryHang", { left: "bellL", right: "bellR", duration: 3 })] },
        ),
        act(
          "walk",
          { to: to(1, -2), stride: 0.85 },
          { over: [act("carryHang", { left: "bellL", right: "bellR", duration: 3 })] },
        ),
        act("putDown", { prop: "bellL", to: { x: 0.75, y: 0, z: -2.3 } }),
        act("putDown", { prop: "bellR", to: { x: 1.25, y: 0, z: -2.3 } }),
        act("selfAction", { kind: "shoulderRoll" }),
      ]),
    ],
    [
      object("sled", "createSled", undefined, -1, -1.85),
      object("bellL", "createKettlebell", "competition", 1.25, -1.7),
      object("bellR", "createKettlebell", "competition", 0.75, -1.7),
    ],
  ),
  scene(
    {
      id: "farmers-carry",
      title: "Farmer's carry",
      summary:
        "An athlete takes a kettlebell off the floor in each hand and carries them down the lane, the arms hanging still.",
      setting: "gym",
      roles: { ari: "athlete" },
      needs: [],
      view: "side",
    },
    "farmers-carry",
    [
      person("ari", "f1", 0, -2, 0, [
        act("pickUp", { prop: "bellL", handle: "grip", hand: "left" }),
        act("pickUp", { prop: "bellR", handle: "grip", hand: "right" }),
        act(
          "walk",
          { to: to(0, 2), stride: 0.85 },
          {
            over: [
              act("carryHang", {
                left: "bellL",
                right: "bellR",
                duration: 3,
              }),
            ],
          },
        ),
      ]),
    ],
    [
      object("bellL", "createKettlebell", "competition", 0.25, -1.7),
      object("bellR", "createKettlebell", "competition", -0.25, -1.7),
    ],
  ),
  scene(
    {
      id: "cool-down",
      title: "Cool-down",
      summary:
        "Four people cool down with yoga poses, a sun salutation and seated and standing stretches.",
      setting: "gym",
      roles: { ama: "member", bex: "member", cas: "member", dov: "member" },
      needs: [],
      refusedUntil: 4929,
    },
    "cool-down",
    [
      person("ama", "f1", -3.6, 0, 0, [
        act("crouch", { depth: "partial", hold: 1 }),
        act("kneel", { kind: "sitBack", hold: 2.5 }),
        act("lieDown", { kind: "supine", hold: 1 }),
      ]),
      person("bex", "m1", -1.2, 0, 0, [
        act("sunSalutation"),
        act("stretch", { kind: "triangle", hold: 1.5 }),
      ]),
      person("cas", "f2", 1.2, 0, 0, [
        act("drillDrill", { kind: "quadStretch", hold: 0.5 }),
        act("drillDrill", { kind: "neckStretch", hold: 0.5 }),
        act("workout", { kind: "chestStretch", hold: 0.3 }),
        act("exercise", { kind: "lungeTwist", count: 2 }),
      ]),
      person("dov", "m2", 3.6, 0, 0, [
        act("seatedFold", { hold: 1.5, manner: { pace: 1.15 } }),
        act("hurdlerStretch", { hold: 1.5, manner: { pace: 1.15 } }),
      ]),
    ],
  ),
  scene(
    {
      id: "partner-stretch",
      title: "Partner stretch",
      summary:
        "A hamstring stretch with a partner: one lies on the back with the right leg raised straight, and the partner walks up and holds the raised calf.",
      setting: "gym",
      roles: { fly: "stretched", gia: "partner" },
      needs: [],
      refusedUntil: 4929,
    },
    "partner-stretch",
    [
      person("fly", "m2", 0, 0, 0, [
        act("pnfHamstring", {}, { anchor: "pnf" }),
      ]),
      person("gia", "f1", 0, 1.3, 180, [
        act(
          "approach",
          { target: at("fly", "calfRight"), at: 0.05 },
          // The helper comes once the leg is raised: the stretch's hold
          // begins at its first reachEnd, the leg at the hip's 80 degrees.
          { sync: { of: "pnf", event: "reachEnd1" } },
        ),
        act("touch", {
          target: at("fly", "calfRight"),
          kind: "hold",
          hold: 12,
        }),
      ]),
    ],
  ),
];
