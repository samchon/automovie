import type { IAutoMovieMotionFrameTarget, IAutoMovieVector3 } from "@automovie/interface";

import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { prepareTabletop } from "./prepareTabletop";
import { SceneBuild } from "./SceneBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, object, person, scene, site, staged, to, toes, world }: typeof SceneBuild = SceneBuild;

const PHONE_TARGET: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  y: { shares: { upperArm: 0.25 } },
  z: { shares: { forearm: 0.85 } },
  facing: {
    y: { x: 0, y: 0, z: -1 },
    z: { x: 0, y: 1, z: 0 },
  },
};

/**
 * A knock's place on the doorway scene's door, on the face toward the host at
 * chest height beside the lever: the door stands at z = 1.
 */
const KNOCK: IAutoMovieMotionFrameTarget = world(0.05, 1.4, 0.97);

/**
 * The kerb stepped over on the stairs-and-ladder scene, across the walker's
 * way: `createKerb` stands with its back face at its origin and its front edge
 * toward `+Z`, so it is turned half round to face the walker coming up `+Z`,
 * its origin (`x`, `z`) its back. The step over reads the edge, the height and
 * the depth from the kerb itself.
 */
const KERB: Pick<IAutoMovieVector3, "x" | "z"> = { x: 2, z: 0.31 };

/**
 * The flight climbed on the stairs-and-ladder scene: the stairs are placed with
 * these risers and treads, their first riser `start` ahead of the toes, and the
 * climb is given the same numbers, so the feet land on the treads the visitor
 * sees.
 */
const STAIRS: IStairGeometry = {
  count: 6,
  riser: 0.17,
  tread: 0.28,
  start: 0.05,
};

/**
 * The fixed ladder climbed on the same scene: placed with `placed` rungs at
 * this spacing, its rungs `start` ahead of the toes and turned to be climbed
 * facing +Z, and the climb reads its rungs from the ladder itself, the feet
 * climbing `rungs` of them. The hands reach about four rungs above the feet, so
 * the ladder stands twice as tall as the feet climb.
 */
const LADDER: ILadderGeometry = { rungs: 4, placed: 8, spacing: 0.3, start: 0.15 };

/** The slowest measured ladder cadence, rungs a minute (Barron et al. 2017), at which the novice climbs. */
const LADDER_CADENCE: number = 17;

/** Seconds the hands take to reach their first rung before the climb. */
const LADDER_REACH: number = 1.9;

/** The climb's window, seconds: the hands' first reach and the rungs at the slowest cadence. */
const LADDER_SECONDS: number = LADDER_REACH + (LADDER.rungs * 60) / LADDER_CADENCE;

/**
 * The everyday scenes at a door, a dressing table, a counter and a flight of
 * stairs, each placed object sized by the same record its action reads.
 */
export const SCENES_PLACES: readonly IScene[] = [
  staged(
    {
      id: "left-luggage",
      title: "Left luggage",
      summary:
        "An attendant hands a traveller his tote over the counter, and the traveller hurries off.",
      setting: "everyday",
      roles: { att: "attendant", trv: "traveller" },
      needs: [],
    },
    "left-luggage",
    { att: "m2", trv: "m2" },
    ({ att, trv }, compiler) => {
      const right: number = -att.measure.shoulderHalfWidth;
      const counter = SceneBuild.before(object("counter", "createTable", "counter", 0, 0, 0, 0, { length: 1.8, mass: 65 }),
        { x: 0, z: 0, yaw: 0, measure: att.measure }, { gap: SceneBuild.STEP_BACK }, compiler);
      const top = prepareTabletop(counter, compiler);
      const depth: number = SceneArchetype.model(counter, undefined, compiler).dimensions.depth!;
      // The traveller stands on the other side, his toes just off its back edge,
      // and his right shoulder faces the attendant's.
      const clear: number = 0.03;
      const across = top.at(right - trv.measure.shoulderHalfWidth, depth + clear + toes(trv.measure));
      // As far from the one's floor point as from the other's.
      const middle: number = (depth + clear + toes(trv.measure) - SceneBuild.STEP_BACK - toes(att.measure)) / 2;
      return {
        performers: [
          person("att", att.body, 0, 0, 0, [
            act("rubEyes", {
              approach: 0.35,
              hold: 0.2,
              recover: 0.35,
              hand: "right",
              strokes: 2,
              strokeSeconds: 0.5,
            }),
            act("look", {
              target: site("trv", "face"),
              rise: 0.35,
              hold: 0.8,
              fall: 0.35,
            }),
            act("nod", SCENE_GESTURES.nod),
            // The tote crosses the counter as left luggage is returned: the
            // attendant sets it down halfway across the top, and the traveller
            // takes it up by its strap once it is let go.
            act("pickUp", { prop: "bag", handle: "handle", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
            act(
              "putDown",
              {
                type: "world",
                prop: "bag",
                hand: "right",
                to: top.at(right, middle),
                carry: 0.45,
                releaseSeconds: 0.2,
                release: 0.35,
                setback: 0.05,
                retreat: 0.05,
              },
              { anchor: "ll-set" },
            ),
            act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 2 } }),
            act("wipe", {
              hand: "right",
              on: top.target(-0.15, 0.0375),
              count: 3,
              radius: 0.09,
              speed: 0.45,
              approachSeconds: 0.45,
              recoverSeconds: 0.45,
            }),
          ]),
          person("trv", trv.body, across.x, across.z, 180, [
            act("checkWatch", SCENE_GESTURES.watch),
            act("raiseHand", { ...SCENE_GESTURES.raiseHand, side: "left" }),
            // His grip closes a beat (the scene's 0.6 s) after the attendant's
            // fingers have opened.
            act(
              "pickUp",
              {
                prop: "bag",
                handle: "handle",
                hand: "right",
                lift: 0.1,
                reach: 0.45,
                gripClosed: 0.12,
                liftOff: 0.2,
                lifted: 0.35,
                carry: SceneBuild.carryTarget("right"),
              },
              {
                sync: {
                  of: "ll-set",
                  event: "release",
                  align: "gripClosed",
                  offset: 0.6,
                },
              },
            ),
            act("nod", SCENE_GESTURES.nod),
            act("wave", { ...SCENE_GESTURES.wave, sides: ["left"], repeat: { ...SCENE_GESTURES.wave.repeat, count: 2 } }),
            // Off to his right and away from the counter.
            act("hurry", { to: to(across.x - 1.78, across.z + 0.8), stride: 0.78, armSwing: 1.1 }),
          ]),
        ],
        objects: [
          counter,
          top.lay({
            subject: "bag", producer: "createBag", kind: "tote", yaw: 90,
            params: { width: 0.36, height: 0.34, depth: 0.12, handleDiameter: 0.016, handleDrop: 0.12, strapDrop: 0.28, mass: 0.45 },
          }, right, 0.0875),
        ],
      };
    },
  ),
  scene(
    {
      id: "doorway",
      title: "Locked door",
      summary:
        "A woman knocks and tries a locked door, waves a friend over and tries again.",
      setting: "everyday",
      roles: { ada: "host", bea: "friend" },
      needs: [],
    },
    "doorway",
    [
      person("ada", "f1", 0, -1.2, 0, [
        act("walk", { to: to(0, 0.7) }),
        act("touch", {
          approach: 0.3,
          hold: 0.45,
          withdraw: 0.3,
          hands: [{ side: "right", surface: "fist", target: KNOCK }],
        }),
        act("look", {
          target: world(0, 1.9, 1),
          rise: 0.3,
          hold: 0.4,
          fall: 0.3,
        }),
        act("openDoor", { door: "door", handle: "push", hand: "right", duration: 1.5, reach: 0.4 }),
        act("shrug", SCENE_GESTURES.shrug),
        act("look", {
          target: site("bea", "face"),
          rise: 0.3,
          hold: 0.35,
          fall: 0.3,
        }),
        act("beckon", SCENE_GESTURES.beckon, { anchor: "door-beckon" }),
        act("openDoor", { door: "door", handle: "push", hand: "right", duration: 1.5, reach: 0.4 }),
        act("rest", { left: "hip", right: "hip", hold: 1.6, approach: 0.35 }),
      ]),
      person("bea", "m1", 1.2, -1.5, 0, [
        act("checkPhone", {
          approach: 0.35,
          hold: 0.6,
          recover: 0.35,
          hand: "right",
          head: 22,
          target: PHONE_TARGET,
        }),
        act("look", {
          target: site("ada", "face"),
          rise: 0.2,
          hold: 0.2,
          fall: 0.2,
        }),
        act("checkWatch", SCENE_GESTURES.watch),
        // Only the wait may be interrupted by the beckon.
        act("stand", { hold: 4 }),
        act(
          "walk",
          { to: to(0.52, 0.61), face: 315 },
          {
            sync: {
              of: "door-beckon",
              event: "stroke",
              latency: "reaction",
            },
          },
        ),
        act("shoulderPat", {
          count: 2,
          side: "left",
          approach: 0.3,
          hold: 0.6,
          withdraw: 0.3,
          target: { type: "site", entity: "ada", site: "shoulderLeft" },
          away: {
            type: "proportional",
            of: { type: "site", entity: "ada", site: "shoulderLeft" },
            axes: "of",
            x: { shares: { handBreadth: 1 } },
            y: { shares: { handBreadth: 1.25 } },
            z: { shares: { handBreadth: -0.75 } },
          },
        }),
      ]),
    ],
    [object("door", "createDoor", "hinged", 0, 1, 0, 0, { hinge: "right", hardware: "lever" })],
  ),
  staged(
    {
      id: "dressing-room",
      title: "Dressing room",
      summary:
        "An actor puts on a hat, checks a mirror, takes a knee and squares her shoulders.",
      setting: "everyday",
      roles: { cyd: "actor" },
      needs: [],
    },
    "dressing",
    { cyd: "f2" },
    ({ cyd }, compiler) => {
      const length: number = 1.8;
      const hatWidth: number = 0.333;
      // The end of the counter lies to the left of her left leg, so that she
      // crouches and steps out to kneel past it and the bag stands clear of it.
      const end: number = cyd.measure.shoulderHalfWidth + 0.08;
      const aside: number = end + length / 2;
      const counter = SceneBuild.before(object("counter", "createTable", "counter", 0, 0, 0, 0, { length, mass: 65 }),
        { x: 0, z: 0, yaw: 0, measure: cyd.measure }, { left: aside }, compiler);
      return {
        performers: [
          person("cyd", cyd.body, 0, 0, 0, [
            act("crouch", {
              depth: { type: "knee", degrees: 110 },
              pitch: 22,
              descend: 0.5,
              hold: 0.4,
              ascend: 0.5,
            }),
            act("pickUp", {
              prop: "hat",
              handle: "hold",
              hand: "left",
              lift: 0.08,
              reach: 0.45,
              gripClosed: 0.12,
              liftOff: 0.2,
              lifted: 0.35,
              carry: SceneBuild.carryTarget("left"),
              use: {
                tip: "wear",
                line: "worn",
                at: { type: "region", region: "crown" },
                round: true,
              },
            }),
            act("dress", {
              item: "hat",
              prop: "hat",
              hand: "left",
              setback: 0.08,
              retreat: 0.08,
              approach: 0.5,
              stroke: 0.45,
              hold: 0.2,
              recover: 0.45,
              ready: {
                type: "proportional",
                of: { type: "site", site: "crown" },
                axes: "of",
                y: { shares: { handBreadth: 1.75 } },
                z: { shares: { handBreadth: 0.5 } },
              },
            }),
            act("look", {
              target: {
                // A mirror ahead and to the left, looked into at eye height.
                type: "proportional",
                of: { type: "root" },
                axes: "of",
                x: { metres: 0.3 },
                y: { shares: { eyeHeight: 1 } },
                z: { metres: 1.5 },
              },
              rise: 0.3,
              hold: 0.4,
              fall: 0.3,
            }),
            act("kneel", {
              kind: "one",
              knee: "right",
              step: 0.45,
              lower: 0.5,
              settle: 0.35,
              hands: 0.5,
              hold: 0.6,
              rise: true,
              posture: {},
            }),
            act("casualStretch", SCENE_GESTURES.shoulderRoll),
            act("rest", { left: "hip", right: "hip", hold: 1, approach: 0.35 }),
            act("squareShoulders", SCENE_GESTURES.squareShoulders),
          ]),
        ],
        objects: [
          object("bag", "createBag", "tote", -0.3, 0.55, 0, 0, {
            width: 0.36, height: 0.34, depth: 0.12, handleDiameter: 0.016, handleDrop: 0.12, strapDrop: 0.28, mass: 0.45,
          }),
          // The hat lies whole on the near end of the counter, by its front
          // edge, so the left hand takes it standing.
          counter,
          prepareTabletop(counter, compiler).lay({
            subject: "hat", producer: "createHat",
            params: { style: "brimHat", width: hatWidth, depth: 0.188, height: 0.105, thickness: 0.004, mass: 0.12 },
          }, (hatWidth - length) / 2, 0.0875),
        ],
      };
    },
  ),
  SceneBuild.staged(
    {
      id: "stairs-and-ladder",
      title: "Stairs and ladder",
      summary:
        "One person climbs stairs and cheers another up a ladder, which a third holds steady.",
      setting: "everyday",
      roles: { dot: "climber", eve: "climber", fin: "walker" },
      needs: [],
    },
    "climb",
    { dot: "f1", eve: "m1", fin: "m2" },
    ({ dot, eve, fin }) => ({ performers: [
      person("dot", dot.body, -1.5, 0, 0, [
        act("climbStairs", {
          pattern: "stepOverStep",
          count: STAIRS.count,
          riser: STAIRS.riser,
          tread: STAIRS.tread,
          start: STAIRS.start,
        }),
        act("look", {
          target: site("eve", "face"),
          rise: 0.35,
          hold: 0.8,
          fall: 0.35,
        }),
        act("cheer", SCENE_GESTURES.cheer),
        act("clap", { ...SCENE_GESTURES.clap, repeat: { ...SCENE_GESTURES.clap.repeat, count: 4 } }),
        act("rest", { left: "hip", right: "hip", hold: 1.2, approach: 0.35 }),
        act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 2 } }),
      ]),
      person("eve", eve.body, 0.5, 0, 0, [
        act("climbLadder", {
          ladder: "ladder",
          rungs: LADDER.rungs,
          holds: { prefix: "rung", rails: ["leftRail", "rightRail"] },
          lead: "right",
          facing: 35,
          grips: "rungs",
          seconds: LADDER_SECONDS,
        }),
      ]),
      person("fin", fin.body, 2, -1, 0, [
        // Stop 0.285 m before the kerb's near side (`KERB`), so every cast's
        // toes stand short of it: the step over refuses a foot that already
        // stands over the obstacle.
        act("walk", { to: to(2, -0.1) }),
        act("stepOver", {
          obstacle: "kerb",
          advance: 0.75,
          timing: {
            prepare: 0.25,
            leadSwing: 0.45,
            transfer: 0.2,
            trailSwing: 0.45,
            settle: 0.25,
          },
        }),
        act("walk", { to: to(0.5, 0.85), face: 180 }),
        act("touch", {
          approach: 0.35,
          hold: 3,
          withdraw: 0.35,
          hands: [
            {
              side: "left",
              surface: "palm",
              target: { type: "site", entity: "ladder", site: "leftRail" },
            },
          ],
        }),
        act("look", {
          target: site("eve", "face"),
          rise: 0.35,
          hold: 0.8,
          fall: 0.35,
        }),
        act("gestureThumbsUp", SCENE_GESTURES.sign),
      ]),
    ], objects: [
      {
        ...object(
          "stairs",
          "createStairs",
          undefined,
          -1.5,
          toes(dot.measure) + STAIRS.start,
          0,
          0,
          {
            steps: STAIRS.count,
            riser: STAIRS.riser,
            tread: STAIRS.tread,
            mass: 40,
            rail: "both",
          },
        ),
        fixed: true,
      },
      // A fixture, so the hands that grip its rungs bear on it.
      {
        ...object(
          "ladder",
          "createLadder",
          "fixed",
          0.5,
          toes(eve.measure) + LADDER.start,
          180,
          0,
          {
            rungs: LADDER.placed,
            spacing: LADDER.spacing,
            width: 0.41,
            rungDiameter: 0.03,
            mass: 1.5,
          },
        ),
        fixed: true,
      },
      {
        ...object("kerb", "createKerb", "kerb", KERB.x, KERB.z, 180),
        fixed: true,
      },
    ] }),
  ),
];

interface IStairGeometry {
  count: number;
  riser: number;
  tread: number;
  start: number;
}

interface ILadderGeometry {
  rungs: number;
  placed: number;
  spacing: number;
  start: number;
}
