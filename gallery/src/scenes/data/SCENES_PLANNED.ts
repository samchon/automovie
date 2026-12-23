import { GALLERY_GAITS } from "./GALLERY_ANIMALS";
import {
  AutoMovieArchetypeDoor,
  type AutoMovieArchetypeDoubleScull,
} from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanStepMediumWater,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPace as Pace, AutoMovieMotionHumanPropActs, AutoMovieMotionHumanSocial,
} from "@automovie/motions";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { ROLLING_RESISTANCE } from "./ROLLING_RESISTANCE";
import { SceneBuild } from "./SceneBuild";
import { SCENE_BREAKAWAY } from "./SCENE_BREAKAWAY";
import { SCENE_GESTURES } from "./SCENE_GESTURES";
import { SCENE_CANNON_CREW } from "./SCENE_CANNON_CREW";
import { SCENE_CHARIOT } from "./SCENE_CHARIOT";
import { SCENE_CHARIOT_DRIVE } from "./SCENE_CHARIOT_DRIVE";
import { SCENE_CLOTH_AND_ROPE } from "./SCENE_CLOTH_AND_ROPE";
import { SCENE_COLUMN_TO_SQUARE } from "./SCENE_COLUMN_TO_SQUARE";
import { SCENE_FINGERS } from "./SCENE_FINGERS";
import { SCENE_LINE_VOLLEY } from "./SCENE_LINE_VOLLEY";
import { SCENE_MOUNTED_ARCHERY } from "./SCENE_MOUNTED_ARCHERY";
import { SCENE_SHOVE_AND_TOPPLE } from "./SCENE_SHOVE_AND_TOPPLE";
import { SCENE_SIEGE } from "./SCENE_SIEGE";
import { SCENE_THROWING_WEAPONS } from "./SCENE_THROWING_WEAPONS";
import { SCENE_TUG_OF_WAR } from "./SCENE_TUG_OF_WAR";
import { TAKE_OFF } from "./TAKE_OFF";
import { prepareParkedCar } from "./prepareParkedCar";
import { sceneFrame } from "./sceneFrame";

const {
  act,
  at,
  fitted,
  mutual,
  object,
  person,
  scene,
  seat,
  sheathed,
  to,
}: typeof SceneBuild = SceneBuild;

/** The stock ox's one measured walking speed in m/s (Catavitello et al., 2018, Table 1). */
const OX_WALK: number = 0.71;

/** The film second the shot rings out in the square. */
const SHOT: number = 4;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

const SIT_TIMING = { descent: 0.55, forward: 0.35, settle: 0.4 } as const;
const CART_STEPS = { lead: "right", length: 0.55, period: 0.55, swing: 0.4, lift: 0.06 } as const;

function gunGoal(entity: string): IAutoMovieMotionFrameTarget {
  return {
    type: "aimed",
    at: { type: "site", site: "shoulderRight" },
    toward: { type: "site", entity, site: "sternum" },
    roll: { type: "root" },
  };
}

function gunRecoil(entity: string): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: gunGoal(entity),
    transform: { position: { x: 0, y: 0.03, z: -0.04 }, rotation: IDENTITY },
  };
}

const BLADE_AXIS = { from: "grip", to: "point", edge: "edge" } as const;

const GUARD_GOAL: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  x: { metres: -0.18 },
  y: { metres: -0.05 },
  z: { shares: { forearm: 1.0 } },
};

const CUT_WINDUP: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "site", site: "crown" },
  axes: "heading",
  x: { metres: -0.15 },
  y: { metres: 0.22 },
  z: { metres: 0.15 },
};

const PARRY_HIGH_OUTSIDE: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  x: { metres: -0.24 },
  y: { metres: 0.16 },
  z: { shares: { forearm: 0.9 } },
};

function knightFootwork(deltaZ: number) {
  const goal = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget => ({
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    x: { metres: side === "left" ? 0.14 : -0.14 },
    z: { metres: deltaZ },
  });
  return {
    first: (deltaZ >= 0 ? "right" : "left") as AutoMovieHumanSide,
    firstGoal: goal(deltaZ >= 0 ? "right" : "left"),
    followGoal: goal(deltaZ >= 0 ? "left" : "right"),
    lift: 0.08,
    firstSeconds: 0.35,
    between: 0.1,
    followSeconds: 0.35,
    hold: 0.25,
    propCue: "firstSettle" as const,
    trunk: {
      type: "trunkLean" as const,
      props: {
        start: "start",
        end: "end",
        toward: { type: "heading" as const, azimuth: 0 },
        angle: 6,
      },
    },
  };
}

const FLINCH_LEFT = {
  effector: { type: "hand" as const, side: "left" as const, surface: "palm" as const },
  target: { type: "site" as const, site: "cheekLeft" },
  align: "frame" as const,
};

const FLINCH_RIGHT = {
  effector: { type: "hand" as const, side: "right" as const, surface: "palm" as const },
  target: { type: "site" as const, site: "cheekRight" },
  align: "frame" as const,
};

const WAIST_LIFT_KEY: IAutoMovieMotionHumanBearing.ICoupleKey = {
  rests: "abdomen",
  on: "sternum",
  turn: 180,
  pitch: 0,
  legs: [20, 35, 10],
  clings: ["shoulderRight", "shoulderLeft"],
  holds: [
    { grips: { type: "borne", region: "hipRight" } },
    { grips: { type: "borne", region: "hipLeft" } },
  ],
};

const OVER_SHOULDER_KEY: IAutoMovieMotionHumanBearing.ICoupleKey = {
  rests: "abdomen",
  on: "shoulderRight",
  turn: 90,
  pitch: 80,
  legs: [35, 50, 10],
  arms: [[80, 20, 15], [80, 20, 15]],
  clings: [null, null],
  holds: [
    null,
    { grips: { type: "borne", region: "thighFrontRight" } },
  ],
};

/** Where the shot rings out: a window across the square, world metres. */
const REPORT: IAutoMovieMotionFrameTarget = world(-7, 3.5, 6);

/** The film second the rabble sees the threat at the street's end. */
const THREAT: number = 1.5;

/** The threat the rabble flees: at the street's end behind them. */
const THREAT_POINT: IAutoMovieMotionFrameTarget = world(0, 1.6, -6);

/**
 * One of the rabble: facing the threat, they turn and run from it at their
 * own pace after their own reaction time, glancing back at it as they go.
 *
 * @param subject The performer.
 * @param body Their body.
 * @param x Starting floor point, metres.
 * @param z Starting floor point, metres.
 * @param pace Their running pace.
 * @param via The floor points they scatter through.
 * @param end Where they stop.
 * @returns The performer.
 */
function fleeing(
  subject: string,
  body: string,
  x: number,
  z: number,
  pace: IAutoMovieMotionHumanRun.IParams["pace"],
  via: IAutoMovieVector3[],
  end: IAutoMovieVector3,
): SceneBuild.Performer {
  return person(subject, body, x, z, 180, [
    act("stand", { hold: 1 }),
    act(
      "run",
      { to: end, via, pace },
      {
        sync: { of: "street", event: "threat", latency: "reaction" },
        over: [
          act("look", { target: THREAT_POINT, rise: 0.2, hold: 0.15, fall: 0.2 }),
        ],
      },
    ),
  ]);
}

/**
 * The carriage's route up the middle of the street, its horses' alike: a
 * trot from a standstill along +Z.
 */
const CARRIAGE_ROUTE: NonNullable<IPlaygroundComposition.IObject["trajectory"]> =
  {
    at: 0,
    cruise: 2.4,
    acceleration: 1,
    deceleration: 1,
    legs: [{ kind: "straight", length: 30 }],
  };

/** The carriage's seat, which the pedestrians watch as it nears. */
const CARRIAGE: IAutoMovieMotionFrameTarget = {
  type: "site",
  entity: "carriage",
  site: "seat",
};

interface IKerbPath {
  entry: IAutoMovieVector3;
  exit: IAutoMovieVector3;
}

/**
 * A pedestrian: they step aside to the kerb, watch the carriage come, walk on
 * along the kerb as it passes, and close back into the street behind it.
 *
 * @param subject The performer.
 * @param body Their body.
 * @param x Starting floor point, metres.
 * @param z Starting floor point, metres.
 * @param yaw Their heading, degrees.
 * @param aside The point at the kerb, then the point they walk to along it.
 * @param end Where they close back into the street.
 * @returns The performer.
 */
function parting(
  subject: string,
  body: string,
  x: number,
  z: number,
  yaw: number,
  aside: IKerbPath,
  end: IAutoMovieVector3,
): SceneBuild.Performer {
  return person(subject, body, x, z, yaw, [
    act("walk", { to: aside.entry }),
    act("look", { target: CARRIAGE, rise: 0.4, hold: 1.2, fall: 0.4 }),
    act("walk", { to: end, via: [aside.exit] }),
  ]);
}

/** The pool's water height above its floor, metres: chest-deep. */
const WATER: number = 1.1;

/** The pool's water a wader walks through, with a current against them. */
const WADE: IAutoMovieMotionHumanStepMediumWater = {
  type: "water",
  depth: WATER,
  current: { x: 0, y: 0, z: -0.3 },
};

/**
 * The diving pool, world metres: its centre, three 2.5 m lanes across and
 * 10 m long, the water standing 1.35 m over the stage floor, the pool edge's
 * one depth (FR 2.3's least where starting platforms stand), and the deck
 * lip the edge's 0.3 m above it.
 */
const DIVE_POOL: Readonly<IRowingBasin> = { x: 4, z: 0, lane: 2.5, length: 10, water: 1.35, freeboard: 0.3 };

/**
 * The starting platform the diver dives from: its top level and 0.7 m over
 * the water, inside FR 2.7's 0.5 to 0.75 m, so the dive's support is level.
 * Its backstroke grip hangs inside the rule's 0.3 to 0.6 m over the water.
 */
const DIVE_EDGE = { deck: 1, ledge: 0.1, mass: 3050 };
const DIVE_BLOCK: Readonly<Record<string, number>> = {
  ...DIVE_EDGE,
  width: DIVE_POOL.lane,
  freeboard: DIVE_POOL.freeboard,
  grip: 0.03,
  handRoom: 0.07,
  platformHeight: 0.7,
  gripHeight: 0.355,
  slope: 0,
};

/**
 * A knight's armour, each piece fitted to the knight and worn on the part it
 * covers from the start: a closed helmet on the head and a cuirass over the
 * chest. A fitting takes one piece a part, so the cuirass covers the chest
 * alone, without mail beneath it.
 *
 * @param knight The wearer.
 * @returns The helmet and the cuirass.
 */
function armoured(knight: string): IPlaygroundComposition.IObject[] {
  return [
    fitted(`${knight}-helmet`, "closedHelmet", knight, undefined, { thickness: 0.002, pad: 0.015 }),
    fitted(`${knight}-cuirass`, "cuirass", knight),
  ];
}

/**
 * The knights' feet apart at the start, metres: wide enough for two longswords
 * (0.96 m blades) after ser's armoured step and cutting advance.
 */
const KNIGHT_GAP: number = 1.65;

/** The armoured step ser closes by before his cut, metres. */
const KNIGHT_STEP: number = 0.35;

/**
 * Where the loading scene parks the van and the pickup along X, world metres,
 * each with the middle of its wheelbase on Z = 0 and its front toward +Z.
 */
const PARKED: Readonly<ITrafficEntry> = {
  van: -1.5,
  pickup: 1.5,
};

/**
 * Loader's stance behind the cargo threshold to take the case up, metres.
 */
const CASE_STANCE: number = 0.7;

/**
 * How far each rear door is swung out, degrees: the scene's choice, wide
 * enough to carry a case between the two leaves.
 */
const REAR_DOOR_SWING: number = 45;

function vanDoorStances(
  van: prepareParkedCar.IContacts,
  vanHandle: Readonly<IFootPair>,
): Record<keyof IFootPair, ITurnPlacement> {
  const open = van.at({
    cargoLeftDoor: [REAR_DOOR_SWING],
    cargoRightDoor: [REAR_DOOR_SWING],
  });
  return {
    left: vanDoorStance("left", vanHandle.left, open("cargoLeftDoorHandle")),
    right: vanDoorStance("right", vanHandle.right, open("cargoRightDoorHandle")),
  };
}

function vanDoorStance(
  side: "left" | "right",
  closed: IAutoMovieVector3,
  open: IAutoMovieVector3,
): ITurnPlacement {
  const along = sceneFrame.normalize(sceneFrame.subtract(open, closed));
  const sign = side === "left" ? 1 : -1;
  const inward: IAutoMovieVector3 = { x: sign * along.z, y: 0, z: -sign * along.x };
  const middle = sceneFrame.addScaled(closed, sceneFrame.subtract(open, closed), 0.5);
  // Author 0.40 m of clearance on the clear side of the outward-bulging hinge arc
  // and put the working shoulder on the chord's middle.
  const mark = sceneFrame.addScaled(
    sceneFrame.addScaled(middle, inward, 0.4),
    along,
    -0.18,
  );
  return { x: mark.x, z: mark.z, yaw: (Math.atan2(-inward.x, -inward.z) * 180) / Math.PI };
}

/**
 * Keep the handle outboard of the crouching thigh. Turn the approach
 * toward the side at about the same standing reach, metres right and ahead.
 */
const AT_HAND: Readonly<IRacketStance> = {
  side: 0.4,
  ahead: 0.23,
};

/**
 * The loader's stance behind the cargo threshold to set the case on the cargo
 * floor, and the case's place in from the floor's rear edge, metres: the
 * scene's choice, the case set where a slight lean reaches.
 */
const VAN_LOAD: Readonly<IVaultPlacement> = {
  stance: 0.3,
  inside: 0.25,
};

/**
 * The tailgate opener's clearance behind the lowered tailgate's end, metres:
 * the scene's choice, a body's half-depth and a little room, so the tailgate
 * comes down clear of the opener.
 */
const TAILGATE_CLEAR: number = 0.155;

/** Shift roughly one shoulder half-width to put the right wrist above the load, metres. */
const TOOLBOX_STANCE: number = 0.2;

/** Turn the free left shoulder toward the closed grip from the stance. */
const TAILGATE_HEADING: number = -25;

/**
 * The walk the tailgate opener carries the toolbox to the pickup over,
 * metres: the scene's choice.
 */
const TOOLBOX_CARRY: number = 1.2;

/**
 * The bonnet opener's stance ahead of the van's front, metres: the scene's
 * choice, the shut lid's edge within the stooping arm and the raised one
 * within reach overhead.
 */
const BONNET_STANCE: number = 0.4;

/**
 * Turn to the report, after the performer's own drawn reaction time.
 *
 * @returns The look, synced to the square's `shot` cue.
 */
function heard(): SceneBuild.Action {
  return act(
    "look",
    { target: REPORT, cue: "signal", rise: 0.35, hold: 1.3, fall: 0.35 },
    { sync: { of: "square", event: "shot", latency: "reaction" } },
  );
}

/**
 * The scenes the follow-up programme (#3503) composed or plans. A planned
 * record waits on the open issues that file the commands it needs, which
 * #4752 removed and no shipped template or composition covers (campaign
 * #4948). Each becomes a composed record when its commands land.
 */
export const SCENES_PLANNED: readonly IScene[] = [
  SCENE_LINE_VOLLEY,
  SCENE_COLUMN_TO_SQUARE,
  scene(
    {
      id: "mob",
      title: "A mob running ragged",
      summary:
        "A rabble scatters from a threat through a street, each at their own speed and start, glancing back.",
      setting: "troops",
      roles: {
        ari: "rioter",
        bo: "rioter",
        cy: "rioter",
        di: "rioter",
        ed: "rioter",
        flo: "rioter",
      },
      needs: [],
      view: "top",
    },
    "mob",
    [
      fleeing("ari", "m1", -1.2, -1, Pace.SPRINT, [to(-2.6, 3), to(-3, 6)], to(-3.2, 10)),
      fleeing("bo", "f1", 0, -1.4, Pace.RUN, [to(0.8, 3.4), to(0.4, 6.5)], to(1.2, 9.6)),
      fleeing("cy", "m2", 1.1, -0.8, Pace.JOG, [to(2.4, 2.6), to(2.8, 5.4)], to(3.2, 8.4)),
      fleeing("di", "f2", -0.4, -0.2, Pace.RUN, [to(-1.4, 3.8), to(-0.6, 7)], to(-1.6, 10.4)),
      fleeing("ed", "m1", 0.6, 0.4, Pace.SPRINT, [to(1.6, 4.4), to(1.4, 7.6)], to(2.4, 11)),
      fleeing("flo", "f1", -1.8, 0.2, Pace.JOG, [to(-3, 3.2), to(-3.4, 5.8)], to(-2.8, 8.6)),
    ],
    [],
    [],
    [],
    { street: [{ name: "threat", seconds: THREAT }] },
  ),
  scene(
    {
      id: "street-carriage",
      title: "Street parting around a carriage",
      summary:
        "Two flows of pedestrians, many in twos and threes, part around a horse-drawn carriage and close behind it, turning their heads as it nears.",
      setting: "street",
      roles: {
        ann: "pedestrian",
        bea: "pedestrian",
        col: "pedestrian",
        dan: "pedestrian",
        eva: "pedestrian",
        fin: "pedestrian",
        gil: "pedestrian",
      },
      needs: [],
      view: "top",
    },
    "street-carriage",
    [
      // The flow walking toward the carriage: a pair and a walker alone.
      parting("ann", "f1", 0.3, 8, 180, { entry: to(2.3, 3), exit: to(2.3, -1.5) }, to(0.4, -5)),
      parting("bea", "m1", 0.9, 8.3, 180, { entry: to(2.9, 3.2), exit: to(2.9, -1.3) }, to(1, -4.8)),
      parting("col", "m2", -0.2, 10, 180, { entry: to(-2.3, 4.4), exit: to(-2.3, -0.6) }, to(-0.3, -4)),
      // The flow walking ahead of it: a three and a walker alone.
      parting("dan", "f2", -0.6, -6, 0, { entry: to(-2.4, -1.4), exit: to(-2.4, 5) }, to(-0.6, 8.5)),
      parting("eva", "f1", -1.2, -6.3, 0, { entry: to(-3, -1.6), exit: to(-3, 4.8) }, to(-1.2, 8.2)),
      parting("fin", "m1", 0, -6.4, 0, { entry: to(-1.8, -1.6), exit: to(-1.8, 4.6) }, to(0, 8)),
      parting("gil", "m2", 0.8, -4.6, 0, { entry: to(2.4, -0.4), exit: to(2.4, 5.4) }, to(0.8, 8.6)),
    ],
    [
      {
        ...object("carriage", "createCarriage", undefined, 0, -16, 0, 0, {
          mass: 500, poleLength: 2.8, floorHeight: 0.55, seatHeight: 0.95, boxHeight: 1.6,
          doorWidth: 0.6, doorHeight: 1.2,
          lineGripHeight: 1.84, lineGripAhead: 0.525, lineGripSpacing: 0.2,
        }),
        trajectory: CARRIAGE_ROUTE,
      },
      { ...SceneBuild.harnessedHorse("near-horse", 0.6, -12.6, 0), gait: GALLERY_GAITS.equine, trajectory: CARRIAGE_ROUTE },
      { ...SceneBuild.harnessedHorse("off-horse", -0.6, -12.6, 0), gait: GALLERY_GAITS.equine, trajectory: CARRIAGE_ROUTE },
    ],
  ),
  scene(
    {
      id: "shot-in-square",
      title: "A shot in a square",
      summary:
        "A shot rings out in a crowded square and every member turns to it after their own reaction time.",
      setting: "street",
      roles: {
        ada: "passer-by",
        ben: "passer-by",
        cal: "passer-by",
        dee: "passer-by",
        eli: "passer-by",
        fay: "passer-by",
        gus: "passer-by",
        hal: "passer-by",
      },
      needs: [],
      view: "top",
    },
    "shot-in-square",
    [
      person("ada", "f1", -2, -1, 0, [
        act("walk", { to: to(-2, 1.4) }),
        act("stand", { hold: 0.5 }),
        heard(),
      ]),
      person("ben", "m1", 0.4, -0.6, 300, [act("stand", { hold: 1 }), heard()]),
      person("cal", "m2", -0.5, 0.4, 120, [act("stand", { hold: 1 }), heard()]),
      person("dee", "f2", 1.6, 1.4, 200, [
        act("checkWatch", SCENE_GESTURES.watch),
        act("stand", { hold: 0.5 }),
        heard(),
      ]),
      person("eli", "m1", 2.6, -1.8, 0, [
        act("walk", { to: to(2.6, 0.6), pace: Pace.SLOW }),
        heard(),
      ]),
      person("fay", "f1", -1.2, 2.6, 160, [act("stand", { hold: 1 }), heard()]),
      person("gus", "m2", 1.2, -2.4, 30, [act("stand", { hold: 1 }), heard()]),
      person("hal", "f2", -2.8, -2.6, 70, [
        act("walk", { to: to(-0.8, -2.2), pace: Pace.SLOW }),
        heard(),
      ]),
    ],
    [],
    [],
    [],
    { square: [{ name: "shot", seconds: SHOT }] },
  ),
  SCENE_MOUNTED_ARCHERY,
  SCENE_CANNON_CREW,
  scene(
    {
      id: "saloon-gunfight",
      title: "Saloon gunfight",
      summary:
        "A gunman takes a revolver off a table, brings it up and fires once; the man at the bar, hit, goes down away from the shot.",
      setting: "combat",
      roles: { cly: "gunman", dex: "drinker" },
      needs: [],
      view: "side",
    },
    "saloon-gunfight",
    [
      // The revolver fires double-action: cocking its hammer first waits on
      // #4953, and a stray shot breaking a bottle on #4956.
      person("cly", "m1", 0, 0, 0, [
        act("draw", { prop: "revolver", hand: "right", lift: 0.15, reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("present", {
          gun: "revolver",
          hand: "right",
          goal: gunGoal("dex"),
          raise: 0.4,
          hold: 0.35,
        }),
        act("present", {
          gun: "revolver",
          hand: "right",
          goal: gunGoal("dex"),
          raise: 0.3,
          hold: 0.35,
        }),
        act(
          "fire",
          {
            gun: "revolver",
            hand: "right",
            goal: gunGoal("dex"),
            recoil: gunRecoil("dex"),
            press: 0.12,
            rise: 0.08,
            recover: 0.3,
          },
          { anchor: "sg-shot" },
        ),
      ]),
      // He goes down at the shot's break, his back falling away from it.
      person("dex", "m2", 0, 5, 180, [
        act("stand", { hold: 1 }),
        act(
          "knockdown",
          { seated: 0.55, roll: 0.45, hold: 1.5 },
          { sync: { of: "sg-shot", event: "break" } },
        ),
      ]),
    ],
    [
      object("table", "createTable", "counter", 0, 0.53, 180, 0, { length: 1.8, mass: 65 }),
      object("revolver", "createHandgun", "revolver", -0.18, 0.3, 0, SceneBuild.COUNTER_TOP, {
        triggerTravel: 0.0125,
        gripDepth: 0.05,
      }),
      // The bar runs along his left, clear of the floor he falls back onto.
      object("bar", "createTable", "counter", -1.1, 5, 90, 0, { length: 1.8, mass: 65 }),
    ],
  ),
  SCENE_SIEGE,
  SCENE_CHARIOT_DRIVE,
  SCENE_CHARIOT,
  rowing(),
  SCENE_THROWING_WEAPONS,
  SCENE_BREAKAWAY,
  scene(
    {
      id: "knights",
      title: "Knights",
      summary:
        "Two knights in helmets and cuirasses fight with longswords.",
      setting: "combat",
      roles: { ser: "knight", tor: "knight" },
      needs: [],
      view: "side",
    },
    "knights",
    [
      person("ser", "m2", 0, 0, 0, [
        act("pickUp", {
          prop: "swordS",
          handle: "grip",
          hand: "right",
          lift: 0.08,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
          use: SceneBuild.BLADE_USE,
        }),
        act("enGarde", { blade: "swordS", side: "right", goal: GUARD_GOAL, raise: 0.4, hold: 1 }),
        // The knights stand out of distance; ser closes in armour before the
        // cut, as the sabre bout's fencer steps in before his.
        act("stageBladeFootwork", knightFootwork(KNIGHT_STEP)),
        act(
          "strikeCut",
          {
            blade: "swordS",
            side: "right",
            target: { type: "site", entity: "tor", site: "crown" },
            outcome: { type: "stop" },
            speed: 9,
            delivery: 0.35,
            follow: 0.12,
            followSeconds: 0.12,
            recovery: 0.4,
            swing: 0.25,
            windupSeconds: 0.25,
            windup: { target: CUT_WINDUP },
          },
          { anchor: "kn-head" },
        ),
        act("stageBladeFootwork", knightFootwork(-KNIGHT_STEP)),
        act("enGarde", { blade: "swordS", side: "right", goal: GUARD_GOAL, raise: 0.35, hold: 0.6 }),
        act(
          "parry",
          {
            blade: "swordS",
            side: "right",
            axis: BLADE_AXIS,
            along: 0.65,
            line: PARRY_HIGH_OUTSIDE,
            approach: 0.25,
            hold: 0.45,
          },
          { anchor: "kn-close" },
        ),
        act(
          "riposte",
          {
            blade: "swordS",
            side: "right",
            target: { type: "site", entity: "tor", site: "chestRight" },
            outcome: { type: "land" },
            speed: 7,
            through: { x: 0, y: 0, z: 1 },
            delivery: 0.3,
            follow: 0.1,
            followSeconds: 0.1,
            recovery: 0.4,
          },
          { anchor: "kn-touch" },
        ),
        act("enGarde", { blade: "swordS", side: "right", goal: GUARD_GOAL, raise: 0.35, hold: 1.5 }),
      ]),
      person("tor", "m1", 0, KNIGHT_GAP, 180, [
        act("pickUp", {
          prop: "swordT",
          handle: "grip",
          hand: "right",
          lift: 0.08,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
          use: SceneBuild.BLADE_USE,
        }),
        act("enGarde", { blade: "swordT", side: "right", goal: GUARD_GOAL, raise: 0.4, hold: 1 }),
        act(
          "parry",
          {
            blade: "swordT",
            side: "right",
            axis: BLADE_AXIS,
            along: 0.65,
            line: { against: { performer: "ser", action: "kn-head" }, share: 0.65 },
            approach: 0.25,
            hold: 0.45,
          },
          { sync: { of: "kn-head", align: "stroke" } },
        ),
        act(
          "lunge",
          {
            blade: "swordT",
            side: "right",
            lead: "right",
            travel: 0.45,
            target: { type: "site", entity: "ser", site: "chestRight" },
            outcome: { type: "stop" },
            speed: 7.5,
            through: { x: 0, y: 0, z: 1 },
            delivery: 0.35,
            follow: 0.1,
            followSeconds: 0.1,
            recovery: 0.45,
          },
          { sync: { of: "kn-close", event: "stroke", align: "stroke" } },
        ),
        act(
          "flinch",
          {
            target: at("ser", "palmRight"),
            intensity: 0.6,
            rise: 0.2,
            recover: 0.4,
            lean: 12,
            duck: 15,
            shift: 0.06,
            left: FLINCH_LEFT,
            right: FLINCH_RIGHT,
          },
          { sync: { of: "kn-touch" } },
        ),
        act("enGarde", { blade: "swordT", side: "right", goal: GUARD_GOAL, raise: 0.35, hold: 1.5 }),
      ]),
    ],
    [
      sheathed("swordS", "longsword", "ser", "left"),
      sheathed("swordT", "longsword", "tor", "left"),
      ...armoured("ser"),
      ...armoured("tor"),
    ],
  ),
  dinner(),
  scene(
    {
      id: "dog-and-ox",
      title: "Dog walker and ox cart",
      summary:
        "A walker with a dog on a lead, and an ox drawing a cart behind its driver.",
      setting: "ride",
      roles: { walker: "dog walker", driver: "cart driver" },
      needs: [],
      view: "three-quarter",
    },
    "dog-and-ox",
    [
      person("walker", "f2", -0.38, 0, 0, [
        act("walk", { to: to(-0.38, 2.25), pace: Pace.SLOW, unevenness: 0 }, {
          over: [act("leadAnimal", { on: "dog", hand: "right", duration: 2.2, transition: 0.24 })],
        }),
      ]),
      person("driver", "m1", 2.9, -0.3, 0, [
        act("walk", { to: to(2.9, 1.15), pace: Pace.SLOW }),
        act("look", { target: { type: "site", entity: "ox", site: "head" }, rise: 0.3, hold: 0.4, fall: 0.3 }),
      ]),
    ],
    [
      {
        ...object("dog", "createDog", undefined, -0.92, -0.32, 0, 0, {
          mass: 22,
          collar: { width: 0.02, thickness: 0.003, leadLength: 1, leadRadius: 0.004 },
        }),
        gait: GALLERY_GAITS.dog,
        trajectory: {
          cruise: 0.78, startSpeed: 0.78, endSpeed: 0.78,
          legs: [{ kind: "straight", length: 2.35 }],
        },
      },
      {
        ...SceneBuild.ox("ox", 2.4, -0.5, {
          mass: 300,
          equipment: { yoke: {
            width: 0.8, radius: 0.04, neckAt: 0.28, clearance: 0.01,
            hook: { radius: 0.01, opening: 0.06, depth: 0.05 },
          } },
        }),
        gait: GALLERY_GAITS.ox,
        trajectory: {
          cruise: OX_WALK, startSpeed: OX_WALK, endSpeed: OX_WALK,
          legs: [{ kind: "straight", length: 2.7 }],
        },
      },
      {
        ...object("ox-cart", "createCart", "cart", 2.4, -2.5, 0, 0, {
          mass: 98, seatHeight: 1.2954, girth: 1.9, withersHeight: 1.6,
          saddleBehind: 0.45, terretX: 0.08, terretHeight: 1.54, tugHeight: 1.12,
          draftHeight: 1.016, buttockLength: 1.72, halfWidthPerGirth: 0.125735,
          lineGripHeight: 1.55, lineGripAhead: 0.35, singleTreeAhead: 0.9,
        }),
        tow: { leader: "ox", site: "hitch" },
      },
    ],
  ),
  SceneBuild.lazyScene(
    {
      id: "van-and-pickup",
      title: "Van and pickup",
      summary:
        "One loader swings a van's rear doors open and sets a case on its cargo floor, another drops a pickup's tailgate and sets a toolbox on it, and a third lifts the van's bonnet.",
      setting: "ride",
      roles: { ann: "loader", ben: "loader", cal: "mechanic" },
      needs: [],
    },
    (compiler) => {
      const van = prepareParkedCar("van", PARKED.van, compiler);
      const pickup = prepareParkedCar("pickup", PARKED.pickup, compiler);
      const vanAt = van.at();
      const pickupAt = pickup.at();
      const vanHandle: Readonly<IFootPair> = {
        left: vanAt("cargoLeftDoorHandle"),
        right: vanAt("cargoRightDoorHandle"),
      };
      const vanRear: number = vanAt("cargoLeftDoor").z;
      const vanStance: Record<keyof IFootPair, ITurnPlacement> = vanDoorStances(van, vanHandle);
      const tailgate: IAutoMovieVector3 = pickupAt("tailgate");
      const tailgateGrip: IAutoMovieVector3 = pickupAt("tailgateGrip");
      const tailgateSwing: number = pickup.travel("tailgate");
      const tailgateEnd: IAutoMovieVector3 = pickup.at({ tailgate: [tailgateSwing] })("tailgateGrip");
      const tailgateStance: number =
        tailgate.z - Math.hypot(tailgateGrip.y - tailgate.y, tailgateGrip.z - tailgate.z) - TAILGATE_CLEAR;
      const tailgateOpening: number = tailgateStance - TAILGATE_CLEAR;
      const bonnetGrip: IAutoMovieVector3 = vanAt("bonnetGrip");
      return scene(
        {
          id: "van-and-pickup",
          title: "Van and pickup",
          summary:
            "One loader swings a van's rear doors open and sets a case on its cargo floor, another drops a pickup's tailgate and sets a toolbox on it, and a third lifts the van's bonnet.",
          setting: "ride",
          roles: { ann: "loader", ben: "loader", cal: "mechanic" },
          needs: [],
        },
        "van-and-pickup",
        [
          // She opens the two doors from the center side of their swing, then
          // steps back to the case and takes it to the cargo floor.
          person(
            "ann",
            "f1",
            vanStance.right.x,
            vanStance.right.z,
            vanStance.right.yaw,
            [
              act("operate", {
                type: "drive",
                target: { type: "site", entity: "van", site: "cargoRightDoorHandle" },
                effector: { type: "hand", side: "right", surface: "grip" },
                mechanism: { type: "swing", angle: REAR_DOOR_SWING },
                reach: 0.35,
                gripClosed: 0.14,
                stroke: 0.55,
                relax: 0.35,
              }),
              act("walk", {
                to: to(vanStance.left.x, vanStance.left.z),
                face: vanStance.left.yaw,
              }),
              act("operate", {
                type: "drive",
                target: { type: "site", entity: "van", site: "cargoLeftDoorHandle" },
                effector: { type: "hand", side: "left", surface: "grip" },
                mechanism: { type: "swing", angle: REAR_DOOR_SWING },
                reach: 0.35,
                gripClosed: 0.14,
                stroke: 0.55,
                relax: 0.35,
              }),
              act("walk", {
                to: to(vanHandle.right.x, vanRear - CASE_STANCE),
                face: 0,
              }),
              act("pickUp", { prop: "case", handle: "handle", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
              act("walk", {
                to: to(PARKED.van, vanRear - VAN_LOAD.stance),
                face: 0,
              }),
              act("putDown", {
                type: "world",
                prop: "case",
                hand: "right",
                to: {
                  x: PARKED.van,
                  y: vanAt("cargo").y,
                  z: vanRear + VAN_LOAD.inside,
                },
                carry: 0.45,
                releaseSeconds: 0.2,
                release: 0.35,
                setback: 0.05,
                retreat: 0.05,
              }),
            ],
          ),
          // He carries the toolbox up in his right hand, drops the tailgate level
          // with his left and sets the toolbox on its middle.
          person(
            "ben",
            "m2",
            tailgateGrip.x,
            tailgateOpening - TOOLBOX_CARRY,
            0,
            [
              act("pickUp", { prop: "toolbox", handle: "handle", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
              act("walk", {
                to: to(tailgateGrip.x, tailgateOpening),
                face: TAILGATE_HEADING,
              }),
              act("operate", {
                type: "drive",
                target: { type: "site", entity: "pickup", site: "tailgateGrip" },
                effector: { type: "hand", side: "left", surface: "grip" },
                mechanism: { type: "swing", angle: tailgateSwing },
                reach: 0.35,
                gripClosed: 0.14,
                stroke: 0.55,
                relax: 0.35,
              }),
              // Shift the carrying shoulder over the loading line once the left
              // hand releases the gate. Stay behind the same swept clearance.
              act("walk", {
                to: to(tailgateGrip.x + TOOLBOX_STANCE, tailgateStance),
                facing: { type: "yaw", yaw: 0 },
                face: 0,
                pace: Pace.SLOW,
              }),
              act("putDown", {
                type: "world",
                prop: "toolbox",
                hand: "right",
                // Let the carrying grip turn to a reachable resting heading.
                to: {
                  x: tailgateGrip.x,
                  y: tailgate.y,
                  z: (tailgate.z + tailgateEnd.z) / 2,
                },
                carry: 0.45,
                releaseSeconds: 0.2,
                release: 0.35,
                setback: 0.05,
                retreat: 0.05,
              }),
            ],
          ),
          // He lifts the bonnet by its leading edge to its full opening, where
          // its hinge springs hold it.
          person("cal", "m1", bonnetGrip.x, bonnetGrip.z + BONNET_STANCE, 180, [
            act("operate", {
              type: "drive",
              target: { type: "site", entity: "van", site: "bonnetGrip" },
              effector: { type: "hand", side: "right", surface: "grip" },
              mechanism: { type: "swing", angle: van.travel("bonnet") },
              reach: 0.35,
              gripClosed: 0.14,
              stroke: 0.55,
              relax: 0.35,
            }),
            act("stand", { hold: 1 }),
          ]),
        ],
        [
          SceneBuild.car("van", "van", PARKED.van, 0),
          SceneBuild.car("pickup", "pickup", PARKED.pickup, 0),
          // Each bag stands at its loader's right foot where the pickUp starts;
          // the case stands low enough for the van's doors to swing over it.
          object(
            "case",
            "createBag",
            "briefcase",
            vanHandle.right.x - AT_HAND.side,
            vanRear - CASE_STANCE + AT_HAND.ahead,
            90,
            0,
            { width: 0.43, height: 0.37, depth: 0.11, handleDiameter: 0.028, mass: 2.6 },
          ),
          object(
            "toolbox",
            "createBag",
            "toolbox",
            tailgateGrip.x - AT_HAND.side,
            tailgateOpening - TOOLBOX_CARRY + AT_HAND.ahead,
            90,
            0,
            { handleDiameter: 0.028, mass: 1.5 },
          ),
        ],
      );
    },
  ),
  SCENE_SHOVE_AND_TOPPLE,
  scene(
    {
      id: "swimming",
      title: "Swimming in water",
      summary:
        "Two swimmers wade out against the current into chest-deep water and swim breaststroke, and a third treads water and floats.",
      setting: "sport",
      roles: { ula: "swimmer", vic: "swimmer", wes: "swimmer" },
      needs: [],
    },
    "swimming",
    [
      person("ula", "f1", -1, -4, 0, [
        act("mediumWalk", { to: to(-1, -1), medium: [WADE] }),
        act("breaststroke", { count: 4, water: WATER }),
        act("floating", { cycles: 2, water: WATER }),
      ]),
      person("vic", "m1", 0.6, 0, 0, [
        // Start on the surface. Later in-place strokes inherit immersion.
        act("swim", { kind: "treadWater", count: 2, water: WATER }),
        act("floating", { cycles: 3, water: WATER }),
        act("treadWater", { cycles: 1, water: WATER }),
      ]),
      person("wes", "m2", 2.2, -4.5, 0, [
        act("mediumWalk", { to: to(2.2, -1.5), medium: [WADE] }),
        act("breaststroke", { count: 5, water: WATER }),
      ]),
    ],
    [
      object("water", "createPoolWater", undefined, 0.6, 1, 0, WATER, {
        width: 6,
        length: 14,
      }),
    ],
  ),
  heavyHaul(),
  SceneBuild.lazyScene(
    {
      id: "diving",
      title: "Diving and twisting",
      summary:
        "One diver drills a twisting back salto and a tour en l'air on the poolside floor; the other dives from a starting platform into the pool.",
      setting: "sport",
      roles: { tia: "diver", ugo: "diver" },
      needs: [],
      view: "side",
    },
    (compiler) => {
      const diveTop: IAutoMovieVector3 = ArchetypeRegistry.build("createPoolEdge", {
        kind: "startingPlatform",
        ...DIVE_BLOCK,
      }, undefined, compiler).affordance("platform").frame.translation;
      return scene(
        {
          id: "diving",
          title: "Diving and twisting",
          summary:
            "One diver drills a twisting back salto and a tour en l'air on the poolside floor; the other dives from a starting platform into the pool.",
          setting: "sport",
          roles: { tia: "diver", ugo: "diver" },
          needs: [],
          view: "side",
        },
        "diving",
        [
          // Dryland: each turn is in place, from standing. The 0.9 m and 0.5 m
          // rises are the scene's choice, a layout's and a dancer's jump.
          person("ugo", "m2", DIVE_POOL.x - 2 * DIVE_POOL.lane - 1, DIVE_POOL.z, 90, [
            act("stand", { hold: 0.6 }),
            act("salto", {
              apex: 0.78,
              push: 0.5,
              depth: 90,
              somersaults: -1,
              twists: 1,
              shape: "straight",
            }),
            act("land", { recover: TAKE_OFF.recover }),
            act("stand", { hold: 0.8 }),
            act("salto", {
              apex: 0.5,
              push: 0.5,
              depth: 90,
              somersaults: 0,
              twists: 2,
              shape: "straight",
            }),
            act("land", { recover: TAKE_OFF.recover }),
          ]),
          // On the starting platform's top, diving 2.5 m out. The rise, entry
          // shape, line-up and stop are the dive test's.
          {
            ...person(
              "tia",
              "f1",
              DIVE_POOL.x + diveTop.x,
              DIVE_POOL.z - DIVE_POOL.length / 2 + diveTop.z,
              0,
              [
                act("stand", { hold: 1.2 }),
                act("dive", {
                  support: { kind: "prop", subject: "block", point: "platform" },
                  water: DIVE_POOL.water,
                  to: {
                    type: "world",
                    transform: {
                      position: {
                        x: DIVE_POOL.x + diveTop.x,
                        y: DIVE_POOL.water,
                        z: DIVE_POOL.z - DIVE_POOL.length / 2 + diveTop.z + 2.5,
                      },
                      rotation: { x: 0, y: 0, z: 0, w: 1 },
                    },
                  },
                  apex: 0.6,
                  push: TAKE_OFF.push,
                  shape: {
                    pitch: 180,
                    joints: {
                      leftUpperArm: [180, 0, 0],
                      rightUpperArm: [180, 0, 0],
                    },
                  },
                  lineup: 0.15,
                  stop: 0.9,
                }),
              ],
            ),
            y: DIVE_POOL.water + DIVE_POOL.freeboard + diveTop.y,
          },
        ],
        [
          object(
            "water",
            "createPoolWater",
            undefined,
            DIVE_POOL.x,
            DIVE_POOL.z,
            0,
            DIVE_POOL.water,
            { width: 3 * DIVE_POOL.lane, length: DIVE_POOL.length },
          ),
          ...([-1, 1] as const).flatMap(
            (end: -1 | 1): ReturnType<typeof object>[] =>
              [-1, 0, 1].map(
                (lane: number): ReturnType<typeof object> => {
                  const block: boolean = end < 0 && lane === 0;
                  return object(
                    block ? "block" : `deck-${end < 0 ? "south" : "north"}-${lane + 2}`,
                    "createPoolEdge",
                    block ? "startingPlatform" : "deckEdge",
                    DIVE_POOL.x + lane * DIVE_POOL.lane,
                    DIVE_POOL.z + (end * DIVE_POOL.length) / 2,
                    end < 0 ? 0 : 180,
                    DIVE_POOL.water + DIVE_POOL.freeboard,
                    block
                      ? DIVE_BLOCK
                      : { ...DIVE_EDGE, width: DIVE_POOL.lane, freeboard: DIVE_POOL.freeboard },
                  );
                },
              ),
          ),
        ],
      );
    },
    ["ugo", "tia"],
  ),
  scene(
    {
      id: "parkour",
      title: "Parkour",
      summary:
        "Two runners drill a low vault, a ledge scramble, a floor recovery and a ladder climb.",
      setting: "sport",
      roles: { ren: "runner", sol: "runner" },
      needs: [],
    },
    "parkour",
    [
      person("ren", "m1", -1.5, 0, 0, [
        act("parkourVault", {
          kind: "vault",
          over: { prop: "vault", point: "top" },
          hand: "right",
          palmDepth: 0.5,
          footDepth: 0.5,
          spread: 0.75,
          clearance: 1.2,
          landing: "entered",
          timing: { planting: 1, palmBearing: 1, stepBearing: 1, throughLanded: 1, recovery: 1 },
        }),
        act("walk", { to: to(-1.5, 2.34), face: 0 }),
        act("scramble", {
          on: { kind: "prop", subject: "ledge", point: "front" },
          durations: [0.6, 0.3, 0.5, 0.6, 0.3, 0.5, 0.4, 0.4],
          lift: 0.12,
          insets: { palms: 0.7, knee: 0.25, feet: 0.15 },
        }),
      ]),
      person("sol", "m2", 1.5, -1.5, 0, [
        act("lieDown", { kind: "prone", kneel: 0.6, stage: 0.6, hold: 0.4, from: "standing" }),
        act("getUp", {
          lead: "right",
          route: [
            { stage: "quadruped", seconds: 0.7, posture: { trunk: { pitch: 85 }, both: { hip: 85, knee: 95 } } },
            { stage: "squat", seconds: 0.8, posture: { trunk: { pitch: 25 }, both: { hip: 105, knee: 110 } } },
            { stage: "stood", seconds: 0.8, posture: { trunk: { pitch: 0 } } },
          ],
        }),
        act("walk", { to: to(1.5, 2.25), face: 0 }),
        act("climbLadder", {
          ladder: "rails",
          rungs: 1,
          holds: { prefix: "rung", rails: ["leftRail", "rightRail"] },
          lead: "right",
          facing: 35,
          grips: "rails",
          seconds: 8,
        }),
      ]),
    ],
    [
      { ...object("vault", "createTable", "coffee", -1.5, 0.72, 0, 0, { height: 0.425, mass: 14 }), fixed: true },
      { ...object("ledge", "createTable", "coffee", -1.5, 2.95, 180, 0, { height: 0.425, mass: 14 }), fixed: true },
      {
        ...object("rails", "createLadder", "fixed", 1.5, 2.6, 180, 0, {
          rungs: 5,
          spacing: 0.3,
          width: 0.41,
          rungDiameter: 0.03,
          mass: 1.5,
        }),
        fixed: true,
      },
      { ...object("backstop", "createWall", "full", 1.5, 3, 0, 0, { height: 2.5, length: 2.4384, thickness: 0.2, mass: 1250 }), fixed: true },
    ],
  ),
  scene(
    {
      id: "lifts-and-carries",
      title: "Lifts and carries",
      summary:
        "A dance lift, a fireman's carry lifted in, a hand to help someone up, a support walk.",
      setting: "partner",
      roles: {
        ama: "dancer",
        ben: "dancer",
        cid: "firefighter",
        dot: "casualty",
        eve: "helper",
        fox: "fallen walker",
        gia: "helper",
        hux: "helper",
        ivo: "injured walker",
      },
      needs: [],
    },
    "lifts-and-carries",
    [
      person("ama", "f1", -4.5, 0.55, 180, [act("stand", { hold: 0.5 })]),
      person("ben", "m2", -4.5, 0, 0, [act("stand", { hold: 0.5 })]),
      person("cid", "m2", -1.5, 0, 0, [act("stand", { hold: 0.5 })]),
      person("dot", "f2", -1.5, 0.55, 180, [act("stand", { hold: 0.5 })]),
      person("eve", "f1", 1.5, -0.2, 0, [act("stand", { hold: 0.5 })]),
      // Facing the helper, so that he sits up toward her hand.
      person("fox", "m1", 1.5, 0.6, 180, [
        act("lieDown", { kind: "supine", lead: "right", side: "right", kneel: 0.6, stage: 0.6, hold: 0.5, from: "standing" }),
      ]),
      // The helper's right ribs meet the walker's left, the second helper's
      // left ribs his right: facing +Z, the helper stands on his +X side.
      person("gia", "f2", 5, 0, 0, [act("stand", { hold: 0.5 })]),
      person("hux", "m1", 4, 0, 0, [act("stand", { hold: 0.5 })]),
      person("ivo", "m2", 4.5, 0, 0, [act("stand", { hold: 0.5 })]),
    ],
    [],
    [
      mutual({
        name: "carry",
        cast: { bearer: "ben", borne: "ama" },
        params: { key: WAIST_LIFT_KEY, hold: 4, lift: 1, setDown: 1 },
      }),
      mutual({
        name: "carry",
        cast: { bearer: "cid", borne: "dot" },
        params: { key: OVER_SHOULDER_KEY, hold: 5, lift: 1.5, setDown: 1 },
      }),
      mutual({
        name: "helpUp",
        cast: { helper: "eve", helped: "fox" },
        params: {
          approach: 0.45,
          hold: 1.2,
          withdraw: 0.45,
          side: "right",
          from: {
            type: "floor", lead: "right", gatherSeconds: 0.7,
            postures: AutoMovieMotionHumanSocial.HELP_POSTURES,
          },
          counter: AutoMovieMotionHumanSocial.HELP_COUNTER,
        },
      }),
      mutual({
        name: "supportWalk",
        cast: { helper: "gia", second: "hux", helped: "ivo" },
        params: {
          approach: 0.45,
          hold: 4,
          withdraw: 0.45,
          route: { target: world(4.5, 0, 3) },
          sites: {
            helper: { shoulder: "shoulderRight", wrist: "wristLeft", back: "backLeft" },
            second: { shoulder: "shoulderLeft", wrist: "wristRight", back: "backRight" },
          },
        },
      }),
    ],
  ),
  scene(
    {
      id: "grappling",
      title: "Grappling rehearsal",
      summary:
        "One actor steps in and holds the other behind the neck with both hands. Back on their marks, they rehearse the turn and the dip that answer the hold.",
      setting: "partner",
      roles: { ari: "actor", bez: "actor" },
      needs: [4942],
    },
    "grappling-rehearsal",
    [
      person("ari", "m1", -1.45, 0, 20, [
        act("walk", { to: to(0, -0.25), face: 0 }),
        // Both hands behind the neck, the elbows before the collarbones.
        act("clinch", {
          partner: "bez", approach: 0.35, hold: 1.2, withdraw: 0.35,
          holds: [
            { kind: "bear", effector: { type: "hand", side: "left", surface: "palm" }, on: { type: "site", entity: "bez", site: "nape" } },
            { kind: "bear", effector: { type: "hand", side: "right", surface: "palm" }, on: { type: "site", entity: "bez", site: "nape" } },
          ],
        }, { anchor: "gr-tie", sync: { of: "gr-set", event: "end" } }),
        act("walk", { to: to(-1.45, 0), face: 20 }),
        act("stand", { hold: 0.4, sway: 0 }),
      ]),
      person("bez", "m2", 1.45, 0, -20, [
        act("walk", { to: to(0, 0.25), face: 180 }),
        act("stand", { hold: 0.5, sway: 0 }, { anchor: "gr-set" }),
        // Held until the hands come away.
        act("stand", { hold: 4, sway: 0 }, { until: { type: "anchor-event", of: "gr-tie", event: "end" } }),
        act("walk", { to: to(1.45, 0), face: -20 }),
        act("stand", { hold: 0.4, sway: 0 }),
      ]),
    ],
    [],
    [
      mutual({
        name: "grappling",
        cast: { initiator: "ari", receiver: "bez" },
        params: {
          approach: 0.4,
          hold: 0.8,
          withdraw: 0.4,
          blocking: {
            initiator: { blocking: { type: "denied" } },
            responder: { blocking: { type: "turn", degrees: 25 } },
          },
        },
      }),
      mutual({
        name: "grappling",
        cast: { initiator: "ari", receiver: "bez" },
        params: {
          approach: 0.4,
          hold: 0.8,
          withdraw: 0.4,
          blocking: {
            initiator: { blocking: { type: "dip", depth: 0.15, pitch: 20 } },
            responder: { blocking: { type: "turn", degrees: 30 } },
          },
        },
      }),
    ],
  ),
  SCENE_TUG_OF_WAR,
  SCENE_FINGERS,
  SCENE_CLOTH_AND_ROPE,
];

/** Two workers hand off a loaded cart and use the crate skid and door. */
function heavyHaul(): IScene {
  const about: SceneBuild.IAbout = {
    id: "heavy-push",
    title: "Moving a loaded cart",
    summary: "Two workers take turns at a loaded trolley. One drags a crated load on a skid while the other pulls open a hinged door.",
    setting: "work",
    roles: { ivy: "worker", mel: "worker" },
    needs: [],
  };
  return SceneBuild.lazyScene(about, (compiler) => {
    const load = 12;
    const crate = { width: 0.4375, height: 0.375, depth: 0.375, mass: 0.4 };
    const cargo = ArchetypeRegistry.build("createBox", { ...crate, load }, undefined, compiler);
    const trolleyParams = { handleHeight: 1, length: 1.15, width: 0.61, handleSpacing: 0.61, gripDiameter: 0.03, mass: 23 };
    // Use the upper end of the door model's mass and opening force bands.
    const doorParams = { hinge: "right", hardware: "lever", mass: 45, force: 22.2 } as const;
    const declaration = AutoMovieArchetypeDoor.create({
      kind: "hinged", ...doorParams, id: "door",
      location: { file: "gallery/src/scenes/data/SCENES_PLANNED.ts", line: 1141, column: 27 },
    });
    const publication = ArchetypeRegistry.requireValue(compiler.model.compile({
      ...declaration, draw: { ...declaration.draw, unseeded: "midpoint" },
    }));
    const joints = ArchetypeRegistry.requireValue(compiler.model.product(publication, { type: "joints" }));
    const hinge = joints.find(({ id }) => id === "hinge");
    if (!hinge?.axes[0]) throw new Error("The heavy-push door needs a hinge.");
    const resistance = ArchetypeRegistry.requireValue(compiler.model.product(publication, {
      type: "jointResistance", joint: hinge.id, channel: hinge.axes[0].channel,
      force: doorParams.force, site: "pull",
    }));
    const handle = publication.model.affordances.find(({ id }) => id === "pull")!.frame.translation;
    const doorX = -2.65;
    const doorZ = 2.9;
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const handles = [
      { side: "left", site: "leftHandle" },
      { side: "right", site: "rightHandle" },
    ] as const;
    function push(z: number) {
      return {
        carrier: "cart",
        handles,
        steps: CART_STEPS,
        resistance: { type: "weight", coefficient: ROLLING_RESISTANCE, load: cargo.dimensions.mass! + load } as const,
        arrival: { position: to(0, z), rotation },
      };
    }
    const mount = (prop: string, point: string) => ({
      prop, point, offset: { position: to(0, 0), rotation },
    });
    return scene(
      about,
      "cart-and-cargo",
      [
        person("ivy", "f1", 0, -0.92, 0, [
          act("approachCart", { cart: "cart", station: world(0, 0, -0.92), steps: CART_STEPS, reach: 0.45 }),
          act("pushCart", push(0.82), { anchor: "cart-first" }),
          act("walk", { to: to(2.05, 0), face: 0 }),
          act("stand", { hold: 0.2, sway: 0 }, { anchor: "cart-clear" }),
          act("pushPull", {
            prop: "skid",
            way: "drag",
            left: "right",
            right: "left",
            force: AutoMovieMotionHumanPropActs.FORCES.LIGHT,
            set: 0.45,
            recover: 0.45,
            steps: CART_STEPS,
            to: to(2.05, 1.3),
          }, { anchor: "crate-drag" }),
        ]),
        person("mel", "m1", -1.25, 0.05, 90, [
          act("stand", { hold: 0.4, sway: 0 }),
          act("walk", { to: to(0, 0), face: 0 }, { sync: { of: "cart-clear", event: "start" } }),
          act("approachCart", { cart: "cart", station: world(0, 0, 0), steps: CART_STEPS, reach: 0.45 }),
          act("pushCart", push(1.62), { anchor: "cart-second" }),
          act("walk", { to: to(doorX + handle.x - 0.17, doorZ + handle.z + 0.37), face: 180 }),
          act("operate", {
            type: "drive",
            target: { type: "site", entity: "door", site: "pull" },
            effector: { type: "hand", side: "right", surface: "grip" },
            mechanism: {
              type: "swing",
              angle: 20,
              // Mel's authored pull budget in newtons.
              load: { ...resistance, maxForce: 35 },
            },
            reach: 0.35,
            gripClosed: 0.14,
            stroke: 0.55,
            relax: 0.35,
          }, { anchor: "door-hinge" }),
        ]),
      ],
      [
        object("cart", "createCart", "trolley", 0, 0, 0, 0, trolleyParams),
        { ...object("cart-crate", "createBox", undefined, 0, 0, 0, 0, { ...crate, load }), mounted: mount("cart", "load") },
        object("skid", "createSled", undefined, 2.05, -0.25, 180, 0, {
          model: "Slice", spacing: 0.45, base: 0.1, hand: 0.12, pole: 0.04, poleMass: 2.3,
        }),
        { ...object("skid-crate", "createBox", undefined, 2.05, -0.25, 0, 0, crate), mounted: mount("skid", "deck") },
        { ...object("door", "createDoor", "hinged", doorX, doorZ, 0, 0, doorParams), fixed: true },
      ],
    );
  });
}

/** Two separately supported rowers ride the same hull and stroke. */
function rowing(): IScene {
  const scull: IPlaygroundComposition.IObject = {
    ...object("scull", "createDoubleScull", undefined, 0, 0),
    trajectory: {
      at: [
        { of: "bow:sit", event: "end" },
        { of: "stroke:sit", event: "end" },
      ],
      legs: [{ kind: "straight", length: 12 }],
      cruise: 1.3,
      acceleration: 0.3,
      deceleration: 0.3,
      water: "swell",
      row: {
        stroke: 2.4,
        driveEnd: 0.7,
        recoveryStart: 0.25,
        bladeClearance: 0.04,
        catch: 62, finish: 43.5,
        slip: { catch: 7.7, finish: 14.1 },
        rhythm: { slope: 0.0084, intercept: 0.251, minimum: 26, maximum: 36.5 },
      },
    },
  };
  const staged: IScene = scene(
    {
      id: "rowing",
      title: "Rowing on a swell",
      summary: "Two rowers pull a double scull across a seeded swell.",
      setting: "ride",
      roles: { bow: "bow rower", stroke: "stroke rower" },
      needs: [],
    },
    "rowing",
    [
      rower("bow", "m1", 0.36),
      rower("stroke", "m2", -1.43),
    ],
    [scull, object("swell", "createPoolWater", undefined, 0, 6, 0, 0, {
      width: 10,
      length: 25,
    })],
  );
  return {
    ...staged,
    composition: {
      ...staged.composition!,
      water: [{
        name: "AutoMovieMotionWave.ocean",
        subject: "swell",
        params: {
          type: "sea",
          level: 0,
          wind: { x: 1.2, y: 0, z: 2.4 },
          shortest: 4.5,
          count: 12,
          choppiness: 0.25,
          seed: "rowing",
        },
      }],
    },
  };

  function rower(
    station: AutoMovieArchetypeDoubleScull.Station,
    body: string,
    z: number,
  ): SceneBuild.Performer {
    const seatName = `${station}Seat`;
    return person(station, body, 0, z, 180, [
      act(
        "sitCarried",
        { seat: seat("scull", seatName), ...SIT_TIMING, hold: 0.1, footrests: true },
        { anchor: `${station}:sit` },
      ),
      act(
        "rideSeated",
        {
          on: "scull",
          duration: 18,
          seat: seatName,
          posture: "seat",
          share: 0,
          feet: { left: `${station}LeftFoot`, right: `${station}RightFoot` },
          hands: { left: `${station}LeftHandle`, right: `${station}RightHandle` },
          approach: 0.4,
        },
        { until: { type: "anchor-event", of: "scull:trajectory", event: "stop" } },
      ),
    ]);
  }
}

/** Serve the dish on one cue and bring the spoon's mounted portion to the mouth. */
function dinner(): IScene {
  const spoon = { length: 0.15, bowl: 0.04, gripDiameter: 0.0095, mass: 0.04 };
  const table: number = 0.736;
  // Cam faces -Z. Leave the handle out on his right (+X), with the bowl
  // pointing back toward his midline. Draw the scoop along the shaft.
  const ready: IAutoMovieRigidTransform = {
    position: { x: -0.08, y: table + 0.021, z: 0.35 },
    rotation: sceneFrame.multiply(
      sceneFrame.axisAngle({ x: 0, y: 1, z: 0 }, 45),
      { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    ),
  };
  const loaded: IAutoMovieRigidTransform = {
    ...ready,
    position: sceneFrame.add(
      ready.position,
      sceneFrame.rotateVector(ready.rotation, { x: 0, y: 0.03, z: 0 }),
    ),
  };
  const lifted: IAutoMovieRigidTransform = {
    ...loaded,
    position: { ...loaded.position, y: table + 0.09 },
  };
  const about: SceneBuild.IAbout = {
    id: "dinner",
    title: "Dinner",
    summary: "Four diners pass a platter, raise a spoonful and drink under a table lamp.",
    setting: "everyday",
    roles: { ade: "host", ben: "guest", cam: "guest", dee: "guest" },
    needs: [],
    practicalLights: [{
      prop: "lamp",
      emitter: "light",
      on: { subject: "ade", action: "dinner-seated", event: "seatContact" },
      color: 0xffdf9d,
      intensity: 8,
    }],
  };
  return SceneBuild.lazyScene(about, (compiler) => {
    const morsel: IAutoMovieVector3 = sceneFrame.add(
      loaded.position,
      sceneFrame.rotateVector(
        loaded.rotation,
        ArchetypeRegistry.build("createSpoon", spoon, undefined, compiler).affordance("face").frame.translation,
      ),
    );
    return scene(
      about,
      "dinner",
    [
      person("ade", "m1", -0.36, -0.58, 0, [
        act("everydaySit", { seat: seat("seatA"), ...SIT_TIMING, hold: 0.4 }, { anchor: "dinner-seated" }),
        // Turn the near rim toward each seated hand. Square the platter
        // between them for the change of grip.
        act("pickUp", { prop: "platter", handle: "rightRim", hand: "left", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
        act(
          "putDown",
          { type: "world", prop: "platter", to: { x: 0, y: table, z: -0.3 }, yaw: 0, hand: "left", carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.05, retreat: 0.05 },
          { anchor: "dinner-pass" },
        ),
      ]),
      person("ben", "f1", 0.36, -0.58, 0, [
        act("everydaySit", { seat: seat("seatB"), ...SIT_TIMING, hold: 0.4 }),
        act(
          "pickUp",
          { prop: "platter", handle: "leftRim", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") },
          { sync: { of: "dinner-pass", event: "release" } },
        ),
        act("putDown", { type: "world", prop: "platter", to: { x: 0.1, y: table, z: -0.235 }, yaw: 35, hand: "right", carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.05, retreat: 0.05 }),
      ]),
      person("cam", "m2", -0.36, 0.63, 180, [
        act("everydaySit", { seat: seat("seatC"), ...SIT_TIMING, hold: 0.4 }),
        act("pickUp", { prop: "spoon", handle: "grip", hand: "right", lift: 0, reach: 0.4 }),
        act("scoop", {
          spoon: "spoon",
          side: "right",
          frame: {
            type: "world",
            transform: { position: to(0, 0), rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
          ready,
          loaded,
          lifted,
          scoopSeconds: 0.4,
          liftSeconds: 0.55,
          food: { prop: "morsel", point: "face" },
        }),
        act("handToFace", {
          approach: 0.4,
          hold: 0.3,
          recover: 0.4,
          hand: "right",
          region: "mouth",
          contact: "drink",
          arrival: "atMouth",
          prop: "spoon",
          site: "face",
          strokeSeconds: 0.4,
        }),
      ]),
      person("dee", "f2", 0.36, 0.63, 180, [
        act("everydaySit", { seat: seat("seatD"), ...SIT_TIMING, hold: 0.6 }),
        act("pickUp", { prop: "mug", handle: "handle", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right"), use: SceneBuild.DRINK_USE }),
        act("handToFace", {
          approach: 0.4,
          hold: 0,
          recover: 0.4,
          hand: "right",
          region: "mouth",
          contact: "drink",
          arrival: "atMouth",
          prop: "mug",
          site: "lip",
          strokeSeconds: 1.71,
        }),
        act("putDown", { type: "world", prop: "mug", hand: "right", to: { x: 0.27, y: table, z: 0.27 }, carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.05, retreat: 0.05 }),
      ]),
    ],
    [
      { ...object("table", "createTable", "dining", 0, 0, 0, 0, { height: table, length: 1.2, mass: 34 }), fixed: true },
      { ...object("seatA", "createSeat", "dining", -0.36, -0.61, 0, 0, { mass: 5 }), fixed: true },
      { ...object("seatB", "createSeat", "dining", 0.36, -0.61, 0, 0, { mass: 5 }), fixed: true },
      { ...object("seatC", "createSeat", "dining", -0.36, 0.66, 180, 0, { mass: 5 }), fixed: true },
      { ...object("seatD", "createSeat", "dining", 0.36, 0.66, 180, 0, { mass: 5 }), fixed: true },
      object("platter", "createTableware", "platter", -0.1, -0.235, -35, table),
      object("plate", "createTableware", "plate", morsel.x, morsel.z, 0, table),
      {
        ...object("spoon", "createSpoon", undefined, ready.position.x, ready.position.z, 0, ready.position.y, spoon),
        rotation: ready.rotation,
      },
      object("morsel", "createFoodPortion", "morsel", morsel.x, morsel.z, 0, morsel.y),
      object("mug", "createDrinkware", "mug", 0.27, 0.27, 0, table, {
        wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31,
      }),
      object("lamp", "createLight", "tableLamp", 0.46, 0.02, 0, table, { mass: 0.81 }),
    ],
  );
  });
}

interface IRowingBasin {
  x: number;
  z: number;
  lane: number;
  length: number;
  water: number;
  freeboard: number;
}

interface ITrafficEntry {
  van: number;
  pickup: number;
}

interface IFootPair {
  left: IAutoMovieVector3;
  right: IAutoMovieVector3;
}

interface ITurnPlacement {
  x: number;
  z: number;
  yaw: number;
}

interface IRacketStance {
  side: number;
  ahead: number;
}

interface IVaultPlacement {
  stance: number;
  inside: number;
}
