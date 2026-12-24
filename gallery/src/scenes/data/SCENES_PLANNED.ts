import { GALLERY_GAITS } from "../../playground/data/GALLERY_GAITS";
import { slowestPace } from "../../playground/package/slowestPace";
import { type AutoMovieArchetypeDoubleScull } from "@automovie/archetypes";

import type { IAutoMovieMotionFrameTarget, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanPace as Pace } from "@automovie/motions";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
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
import { preparePlacedObject } from "./preparePlacedObject";
import { sceneFrame } from "./sceneFrame";
import { StageBuild } from "./StageBuild";

const {
  act,
  arm,
  at,
  fitted,
  object,
  person,
  scene,
  seat,
  sheathed,
  staged,
  to,
  site,
}: typeof SceneBuild = SceneBuild;

/** The one speed in m/s at which the walk of each animal was measured. */
const OX_WALK: number = slowestPace(GALLERY_GAITS.ox);
const DOG_WALK: number = slowestPace(GALLERY_GAITS.dog);

const SIT_TIMING = { descent: 0.55, forward: 0.35, settle: 0.4 } as const;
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

/**
 * A knight's armour, each piece fitted to the knight and worn on the part it
 * covers from the start: a closed helmet on the head and a cuirass over the
 * chest.
 *
 * @todo The mail shirt goes on beneath the cuirass once `@automovie/archetypes`
 *   makes it a cloth. It is one rigid shell on the chest that reaches the
 *   thighs, which the legs of a fighter would pass through.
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

/** A knight's longsword in the sword hand. */
const SER_SWORD = { blade: "swordS", side: "right" } as const;
const TOR_SWORD = { blade: "swordT", side: "right" } as const;

/** A heavy step in armour, longer and slower than a fencer's: its length in half shoulder widths and its seconds. */
const KNIGHT_STEP = { lead: "right", length: 1.75, seconds: 1.05 } as const;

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
  van: preparePlacedObject.IContacts,
  vanHandle: Readonly<IFootPair>,
): Record<keyof IFootPair, ITurnPlacement> {
  const open = van.at({
    cargoLeftDoor: REAR_DOOR_SWING,
    cargoRightDoor: REAR_DOOR_SWING,
  });
  return {
    left: vanDoorStance("left", vanHandle.left, open("cargoLeftDoorHandle").position),
    right: vanDoorStance("right", vanHandle.right, open("cargoRightDoorHandle").position),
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
 * The scenes the follow-up programme (#3503) composed or plans. A planned
 * record waits on the open issues that file the commands it needs, which
 * #4752 removed and no shipped template or composition covers (campaign
 * #4948). Each becomes a composed record when its commands land.
 */
export const SCENES_PLANNED: readonly IScene[] = [
  SCENE_LINE_VOLLEY,
  SCENE_COLUMN_TO_SQUARE,
  StageBuild.scene(
    {
      id: "mob",
      title: "A mob running ragged",
      summary: "A rabble scatters from a threat through a street, each at their own start and way, glancing back.",
      setting: "troops",
      roles: { ari: "rioter", bo: "rioter", cy: "rioter", di: "rioter", ed: "rioter", flo: "rioter" },
      view: "top",
    },
    ([
      ["ari", "m-tall", -1.2, -1, -18, 1.7], ["bo", "f-average", 0, -1.4, 6, 1.9], ["cy", "m-heavy", 1.1, -0.8, 14, 2.3],
      ["di", "f-tall", -0.4, -0.2, -7, 1.8], ["ed", "m-average", 0.6, 0.4, 10, 1.6], ["flo", "f-short", -1.8, 0.2, -10, 2.1],
    ] as const).flatMap(([player, person, x, z, away, late]) => [
      // Each faces the threat, starts back from it and runs the other way.
      ...StageBuild.shows(player, person, { x, z, yaw: 180 }, ["reaction-flinch-ahead"], late),
      ...StageBuild.shows(player, person, { x, z, yaw: away }, ["scene-look-back-run"]),
    ]),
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
      { ...SceneBuild.stock("near-horse", "harnessedHorse", 0.6, -12.6), gait: GALLERY_GAITS.equine, trajectory: CARRIAGE_ROUTE },
      { ...SceneBuild.stock("off-horse", "harnessedHorse", -0.6, -12.6), gait: GALLERY_GAITS.equine, trajectory: CARRIAGE_ROUTE },
    ],
  ),
  StageBuild.scene(
    {
      id: "shot-in-square",
      title: "A shot in a square",
      summary: "A shot rings out in a crowded square and every member turns to it after their own reaction time.",
      setting: "street",
      roles: { ada: "passer-by", ben: "passer-by", cal: "passer-by", dee: "passer-by", eli: "passer-by", fay: "passer-by", gus: "passer-by", hal: "passer-by" },
      view: "top",
    },
    [
      ...([
        ["ada", "f-average", { x: -2, z: -1 }, [{ x: -2, z: 1.4, yaw: 193 }]], ["eli", "m-average", { x: 2.6, z: -1.8 }, [{ x: 2.6, z: 0.6, yaw: 180 }]],
        ["hal", "f-tall", { x: -2.8, z: -2.6 }, [{ x: -0.8, z: -2.2, yaw: 203 }]],
      ] as const).map(([player, person, from, to]) => StageBuild.walks(player, { [player]: { person, from, to, pace: "stroll" } })),
      ...StageBuild.shows("dee", "f-short", { x: 1.6, z: 1.4, yaw: 218 }, ["face-check-watch"]),
      // The shot rings in the fourth second from a window ahead on the left of the square.
      ...([
        ["ada", "f-average", -2, 1.4, 193, "cued-signal", 0.1], ["ben", "m-average", 0.4, -0.6, 192, "cued-signal", 0], ["cal", "m-tall", -0.5, 0.4, 231, "head-80", 0.2],
        ["dee", "f-short", 1.6, 1.4, 218, "head-80", 0.05], ["eli", "m-average", 2.6, 0.6, 180, "cued-signal", 0.15], ["fay", "f-heavy", -1.2, 2.6, 180, "cued-signal", 0.25],
        ["gus", "m-heavy", 1.2, -2.4, 236, "head-80", 0.12], ["hal", "f-tall", -0.8, -2.2, 203, "cued-signal", 0.3],
      ] as const).flatMap(([player, person, x, z, yaw, look, late]) => StageBuild.shows(player, person, { x, z, yaw }, [`gaze-look-${look}`], 4 + late)),
    ],
  ),
  SCENE_MOUNTED_ARCHERY,
  SCENE_CANNON_CREW,
  StageBuild.scene(
    {
      id: "saloon-gunfight",
      title: "Saloon gunfight",
      summary: "A gunman draws, brings the gun up and fires once; the man at the bar goes down away from the shot.",
      setting: "combat",
      roles: { cly: "gunman", dex: "drinker" },
      view: "side",
    },
    [
      ...StageBuild.shows("cly", "m-average", {}, ["firearm-draw", "firearm-present-lowReady", "firearm-present-aim", "firearm-fire-round"]),
      ...StageBuild.shows("dex", "m-tall", { z: 5, yaw: 180 }, ["reaction-knockdown"], 9),
      {
        id: "bar",
        plays: {
          type: "composition", expects: [],
          composition: {
            performers: [], acts: [], seconds: 1,
            objects: [{ subject: "bar", producer: "createTable", kind: "counter", x: -1.1, z: 5, yaw: 90, fixed: true, params: { length: 1.8, mass: 65 } }],
          },
        },
      },
    ],
  ),
  SCENE_SIEGE,
  SCENE_CHARIOT_DRIVE,
  SCENE_CHARIOT,
  rowing(),
  SCENE_THROWING_WEAPONS,
  SCENE_BREAKAWAY,
  staged(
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
    { ser: "m2", tor: "m1" },
    ({ ser, tor }) => ({ performers: [
      person("ser", ser.body, 0, 0, 0, [
        SceneBuild.unsheathe("swordS"),
        act("enGarde", { ...SER_SWORD, raise: 0.4, hold: 1 }),
        // The knights stand out of distance; ser closes in armour before the
        // cut, as the sabre bout's fencer steps in before his.
        act("stageBladeFootwork", { ...KNIGHT_STEP, direction: "forward" }),
        act(
          "strikeCut",
          { ...SER_SWORD, target: site("tor", "crown"), parried: true, advance: "step", lead: "right" },
          { anchor: "kn-head" },
        ),
        act("stageBladeFootwork", { ...KNIGHT_STEP, direction: "back", length: 2.3 }),
        act("enGarde", { ...SER_SWORD, raise: 0.35, hold: 0.6 }),
        act("parry", { ...SER_SWORD, approach: 0.25, hold: 0.45 }, { anchor: "kn-close" }),
        act(
          "riposte",
          { ...SER_SWORD, target: site("tor", "chestRight"), advance: "lunge", lead: "right" },
          { anchor: "kn-touch" },
        ),
        act("enGarde", { ...SER_SWORD, raise: 0.35, hold: 1.5 }),
      ]),
      // Far enough apart that tor's lunge brings the point to the parry, and
      // near enough that ser's edge reaches tor's after two steps.
      person("tor", tor.body, 0, 1.7 * (arm(ser.measure) + arm(tor.measure)), 180, [
        SceneBuild.unsheathe("swordT"),
        act("enGarde", { ...TOR_SWORD, raise: 0.4, hold: 1 }),
        act(
          "parry",
          { ...TOR_SWORD, line: { against: { performer: "ser", action: "kn-head" } }, approach: 0.25, hold: 0.45 },
          { sync: { of: "kn-head", align: "stroke" } },
        ),
        act(
          "lunge",
          { ...TOR_SWORD, target: site("ser", "chestRight"), parried: true, travel: 0.35, lead: "right" },
          { sync: { of: "kn-close", event: "stroke", align: "stroke" } },
        ),
        act(
          "flinch",
          {
            ...SCENE_GESTURES.flinch,
            target: at("ser", "palmRight"),
            intensity: 0.6,
          },
          { sync: { of: "kn-touch" } },
        ),
        act("enGarde", { ...TOR_SWORD, raise: 0.35, hold: 1.5 }),
      ]),
    ], objects: [
      sheathed("swordS", "longsword", "ser", "left"),
      sheathed("swordT", "longsword", "tor", "left"),
      ...armoured("ser"),
      ...armoured("tor"),
    ] }),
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
          cruise: DOG_WALK, startSpeed: DOG_WALK, endSpeed: DOG_WALK,
          legs: [{ kind: "straight", length: 2.35 }],
        },
      },
      {
        ...SceneBuild.stock("ox", "ox", 2.4, -0.5, 0, {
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
    (compiler, about) => {
      const vanObject: IPlaygroundComposition.IObject = SceneBuild.stock("van", "van", PARKED.van, 0);
      const pickupObject: IPlaygroundComposition.IObject = SceneBuild.stock("pickup", "pickup", PARKED.pickup, 0);
      const van = preparePlacedObject(vanObject, compiler);
      const pickup = preparePlacedObject(pickupObject, compiler);
      const vanAt = van.at();
      const pickupAt = pickup.at();
      const vanHandle: Readonly<IFootPair> = {
        left: vanAt("cargoLeftDoorHandle").position,
        right: vanAt("cargoRightDoorHandle").position,
      };
      const vanRear: number = vanAt("cargoLeftDoor").position.z;
      const vanStance: Record<keyof IFootPair, ITurnPlacement> = vanDoorStances(van, vanHandle);
      const tailgate: IAutoMovieVector3 = pickupAt("tailgate").position;
      const tailgateGrip: IAutoMovieVector3 = pickupAt("tailgateGrip").position;
      const tailgateSwing: number = pickup.travel("tailgate");
      const tailgateEnd: IAutoMovieVector3 = pickup.at({ tailgate: tailgateSwing })("tailgateGrip").position;
      const tailgateStance: number =
        tailgate.z - Math.hypot(tailgateGrip.y - tailgate.y, tailgateGrip.z - tailgate.z) - TAILGATE_CLEAR;
      const tailgateOpening: number = tailgateStance - TAILGATE_CLEAR;
      const bonnetGrip: IAutoMovieVector3 = vanAt("bonnetGrip").position;
      return scene(
        about,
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
                  y: vanAt("cargo").position.y,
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
          vanObject,
          pickupObject,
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
  StageBuild.scene(
    {
      id: "swimming",
      title: "Swimming in water",
      summary: "Two swimmers go by turns under the surface and over it, and a third treads water and floats.",
      setting: "sport",
      roles: { ula: "swimmer", vic: "swimmer", wes: "swimmer" },
    },
    [
      ...StageBuild.shows("ula", "f-average", { x: -2.4, z: -4 }, ["swim-immersed-breaststroke", "swim-floating"]),
      ...StageBuild.shows("vic", "m-average", {}, ["swim-treadWater", "swim-floating", "swim-treadWater"]),
      ...StageBuild.shows("wes", "m-tall", { x: 2.4, z: -4.5 }, ["swim-frontCrawl", "swim-immersed-breaststroke"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "heavy-push",
      title: "Moving a loaded cart",
      summary: "One worker pushes a heavy crate and drags another behind; a second one steers a loaded trolley round a bend and opens a door by its lever.",
      setting: "work",
      roles: { ivy: "worker", mel: "worker" },
    },
    [
      ...StageBuild.shows("ivy", "f-average", { x: 1.5 }, ["push-pull-heavy", "push-pull-drag"]),
      ...StageBuild.shows("mel", "m-average", { x: -1.5 }, ["pushed-trolley-bend", "affordance-door-lever"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "diving",
      title: "Diving and twisting",
      summary: "One diver drills a back salto and a twisting one on the poolside floor; the other dives from a platform.",
      setting: "sport",
      roles: { tia: "diver", ugo: "diver" },
      view: "side",
    },
    [
      ...StageBuild.shows("ugo", "m-lean-muscular", { x: -4 }, ["gymnastics-salto-back", "aerial-salto-twist"]),
      ...StageBuild.shows("tia", "f-lean-muscular", {}, ["gymnastics-platform-dive"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "parkour",
      title: "Parkour",
      summary: "Two runners drill a low vault, a ledge scramble, a floor recovery and a ladder climb.",
      setting: "sport",
      roles: { ren: "runner", sol: "runner" },
    },
    [
      ...StageBuild.shows("ren", "m-average", { x: -2.5 }, ["sport-step-vault", "climb-scramble-ledge"]),
      ...StageBuild.shows("sol", "f-lean-muscular", { x: 2.5 }, ["floor-get-up", "climb-ladder-up"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "lifts-and-carries",
      title: "Lifts and carries",
      summary: "A lift before the chest, a fireman's carry, a hand to help someone up from the floor, and a support walk.",
      setting: "partner",
      roles: { ben: "dancer", cid: "firefighter", fox: "fallen walker", ivo: "injured walker" },
    },
    [
      ...StageBuild.shows("ben", "m-tall", { x: -4.5 }, ["social-act-lift-child"]),
      ...StageBuild.shows("cid", "m-muscular", { x: -1.5 }, ["social-rescue-over-shoulder"]),
      ...StageBuild.shows("fox", "m-average", { x: 1.5 }, ["social-act-help-up-floor"]),
      ...StageBuild.shows("ivo", "m-average", { x: 4.5 }, ["social-support-walk"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "grappling",
      title: "Grappling rehearsal",
      summary: "One actor holds the other behind the neck with both hands. Then they rehearse the turn and the dip that answer a hold, and one that is refused.",
      setting: "partner",
      roles: { ari: "actor" },
    },
    StageBuild.shows("ari", "m-average", {}, ["grappling-clinch-plum", "clinch-stage-side", "clinch-stage-turned-under", "clinch-stage-denied"]),
  ),
  SCENE_TUG_OF_WAR,
  SCENE_FINGERS,
  SCENE_CLOTH_AND_ROPE,
];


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
