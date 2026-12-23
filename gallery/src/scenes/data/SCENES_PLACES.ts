import type { IAutoMovieMotionFrameTarget, IAutoMovieVector3 } from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, object, person, scene, to }: typeof SceneBuild = SceneBuild;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

function faceOf(entity: string): IAutoMovieMotionFrameTarget {
  return { type: "site", entity, site: "face" };
}

const WATCH_TARGET: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  y: { metres: 0.08 },
  z: { shares: { forearm: 0.85 } },
};

const PHONE_TARGET: IAutoMovieMotionFrameTarget = {
  ...WATCH_TARGET,
  facing: {
    y: { x: 0, y: 0, z: -1 },
    z: { x: 0, y: 1, z: 0 },
  },
};

const SHOULDER_ORBIT = {
  enter: {
    duration: 0.35,
    angles: { leftShoulder: [0, 10, 0] as const, rightShoulder: [0, 10, 0] as const },
  },
  peak: {
    duration: 0.35,
    angles: { leftShoulder: [0, -8, 0] as const, rightShoulder: [0, -8, 0] as const },
  },
  leave: {
    duration: 0.4,
    peak: 0.2,
    angles: { leftShoulder: [0, 6, 0] as const, rightShoulder: [0, 6, 0] as const },
  },
};

/**
 * A point on a counter top in front of a person facing +Z, just behind its
 * front edge.
 *
 * @param x Along the counter, metres.
 * @returns The target.
 */
function work(x: number): IAutoMovieMotionFrameTarget {
  return world(x, SceneBuild.COUNTER_TOP, 0.37);
}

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
 * How far a standing person's toes lie ahead of their floor point, metres (an
 * estimate across the site's bodies), from which a climb measures where its
 * stairs or ladder begin.
 */
const TOE: number = 0.2;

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
  scene(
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
    [
      person("att", "m2", 0, 0, 0, [
        act("rubEyes", {
          approach: 0.35,
          hold: 0.2,
          recover: 0.35,
          hand: "right",
          subject: "att",
          strokes: 2,
          strokeSeconds: 0.5,
          to: { type: "site", site: "cheekRight" },
        }),
        act("look", {
          target: faceOf("trv"),
          rise: 0.35,
          hold: 0.8,
          fall: 0.35,
        }),
        act("nod", SCENE_GESTURES.nod),
        // The tote crosses the counter as left luggage is returned: the
        // attendant sets it down on the traveller's side of the top, and the
        // traveller takes it up by its strap once it is let go.
        act("pickUp", { prop: "bag", handle: "handle", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act(
          "putDown",
          {
            type: "world",
            prop: "bag",
            hand: "right",
            to: { x: -0.36, y: SceneBuild.COUNTER_TOP, z: 0.42 },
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
          on: work(-0.15),
          count: 3,
          radius: 0.09,
          speed: 0.45,
          approachSeconds: 0.45,
          recoverSeconds: 0.45,
        }),
      ]),
      // Near enough to take up the tote from the counter's corner by him and inside the attendant's opening gaze field.
      person("trv", "m2", -0.42, 0.3, 65, [
        act("checkWatch", { approach: 0.4, hold: 0.8, recover: 0.4, target: WATCH_TARGET }),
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
        act("hurry", { to: to(-2.2, -0.5), stride: 0.78, armSwing: 1.1 }),
      ]),
    ],
    [
      object("counter", "createTable", "counter", 0, 0.65, 180, 0, { length: 1.8, mass: 65 }),
      object(
        "bag",
        "createBag",
        "tote",
        -0.18,
        0.42,
        90,
        SceneBuild.COUNTER_TOP,
        { width: 0.36, height: 0.34, depth: 0.12, handleDiameter: 0.016, handleDrop: 0.12, strapDrop: 0.28, mass: 0.45 },
      ),
    ],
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
          target: faceOf("bea"),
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
          target: faceOf("ada"),
          rise: 0.2,
          hold: 0.2,
          fall: 0.2,
        }),
        act("checkWatch", { approach: 0.4, hold: 0.8, recover: 0.4, target: WATCH_TARGET }),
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
            type: "offset",
            of: { type: "site", entity: "ada", site: "shoulderLeft" },
            transform: { position: { x: 0.08, y: 0.1, z: -0.06 }, rotation: IDENTITY },
          },
        }),
      ]),
    ],
    [object("door", "createDoor", "hinged", 0, 1, 0, 0, { hinge: "right", hardware: "lever" })],
  ),
  scene(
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
    [
      person("cyd", "f2", 0, 0, 0, [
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
            at: { region: "crown" },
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
            type: "offset",
            of: { type: "site", site: "crown" },
            transform: { position: { x: 0, y: 0.14, z: 0.04 }, rotation: IDENTITY },
          },
        }),
        act("look", {
          target: {
            type: "offset",
            of: { type: "root" },
            transform: { position: { x: 0.3, y: 1.6, z: 1.5 }, rotation: IDENTITY },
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
          hold: 0.6,
          rise: true,
          posture: {},
        }),
        act("selfAction", {
          kind: "shoulderRoll",
          approach: 0.25,
          settle: 0.2,
          recover: 0.25,
          orbits: [SHOULDER_ORBIT],
        }),
        act("rest", { left: "hip", right: "hip", hold: 1, approach: 0.35 }),
        act("squareShoulders", SCENE_GESTURES.squareShoulders),
      ]),
    ],
    [
      object("bag", "createBag", "tote", -0.3, 0.55, 0, 0, {
        width: 0.36, height: 0.34, depth: 0.12, handleDiameter: 0.016, handleDrop: 0.12, strapDrop: 0.28, mass: 0.45,
      }),
      // A counter to the left of the bag and the hat near its front edge in
      // line with the left shoulder, the mirror of `SceneBuild.counter`'s
      // place for the right hand, so the left hand takes it standing.
      object("counter", "createTable", "counter", 0.6, 0.53, 180, 0, { length: 1.8, mass: 65 }),
      object(
        "hat",
        "createHat",
        undefined,
        0.18,
        0.3,
        0,
        SceneBuild.COUNTER_TOP,
        { thickness: 0.004, mass: 0.12 },
      ),
    ],
  ),
  scene(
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
    [
      person("dot", "f1", -1.5, 0, 0, [
        act("climbStairs", {
          pattern: "stepOverStep",
          count: STAIRS.count,
          riser: STAIRS.riser,
          tread: STAIRS.tread,
          start: STAIRS.start,
        }),
        act("look", {
          target: faceOf("eve"),
          rise: 0.35,
          hold: 0.8,
          fall: 0.35,
        }),
        act("cheer", SCENE_GESTURES.cheer),
        act("clap", { ...SCENE_GESTURES.clap, repeat: { ...SCENE_GESTURES.clap.repeat, count: 4 } }),
        act("rest", { left: "hip", right: "hip", hold: 1.2, approach: 0.35 }),
        act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 2 } }),
      ]),
      person("eve", "m1", 0.5, 0, 0, [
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
      person("fin", "m2", 2, -1, 0, [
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
          target: faceOf("eve"),
          rise: 0.35,
          hold: 0.8,
          fall: 0.35,
        }),
        act("gestureThumbsUp", SCENE_GESTURES.sign),
      ]),
    ],
    [
      {
        ...object(
          "stairs",
          "createStairs",
          undefined,
          -1.5,
          TOE + STAIRS.start,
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
          TOE + LADDER.start,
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
    ],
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
