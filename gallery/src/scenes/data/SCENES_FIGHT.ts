import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPace, AutoMovieMotionHumanStep } from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";

const { act, at, counter, object, person, scene, sheathed, to }: typeof SceneBuild =
  SceneBuild;

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

/** A fencing advance and retreat, metres: under the stage footwork's cap of 0.23 of the stature, as the sabre bout plays it. */
const STEP: number = 0.35;

/** Mac returns to his opening mark after recovering his balance. */
const MAC_MARK: number = 0.52;

/** Region site on another performer, as a live frame target. */
function site(
  entity: string,
  region: AutoMovieHumanoidRegion,
): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity, site: region };
}

/** Ringeck / Liechtenauer blade guard placements in arm-length shares. */
const BLADE_GUARDS: Readonly<
  Record<
    IAutoMovieMotionHumanSwordGuard.Guard,
    Readonly<Record<"hilt" | "point" | "edge", IAutoMovieMotionHumanSword.IParts>>
  >
> = {
  high: {
    hilt: { out: 0.05, up: 0.55, forward: 0.3 },
    point: { out: 0, up: 0.9, forward: -0.4 },
    edge: { out: 0, up: 0, forward: 1 },
  },
  shoulder: {
    hilt: { out: 0, up: 0.05, forward: 0.3 },
    point: { out: 0.1, up: 0.95, forward: -0.3 },
    edge: { out: 0, up: 0, forward: 1 },
  },
  middle: {
    hilt: { out: -0.15, up: -0.6, forward: 0.35 },
    point: { out: -0.1, up: 0.45, forward: 0.9 },
    edge: { out: 0, up: -1, forward: 0 },
  },
  low: {
    hilt: { out: -0.15, up: -0.6, forward: 0.35 },
    point: { out: 0, up: -0.55, forward: 0.85 },
    edge: { out: 0, up: -1, forward: 0 },
  },
  ox: {
    hilt: { out: 0.1, up: 0.3, forward: 0.3 },
    point: { out: -0.1, up: -0.1, forward: 1 },
    edge: { out: 0, up: 1, forward: 0 },
  },
  hanging: {
    hilt: { out: 0.15, up: 0.4, forward: 0.55 },
    point: { out: -0.35, up: -0.85, forward: 0.4 },
    edge: { out: 0, up: 1, forward: 0 },
  },
  tail: {
    hilt: { out: 0.15, up: -0.65, forward: 0.1 },
    point: { out: 0.1, up: -0.5, forward: -0.85 },
    edge: { out: 0, up: -1, forward: 0 },
  },
};

/** Guard shoulder goal frame (+Y toward point, +Z toward true edge). */
function guardGoal(
  guard: IAutoMovieMotionHumanSwordGuard.Guard,
  side: AutoMovieHumanSide = "right",
): IAutoMovieMotionFrameTarget {
  const { hilt, point, edge } = BLADE_GUARDS[guard];
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: `${side}UpperArm`,
  };
  const direct = (parts: IAutoMovieMotionHumanSword.IParts): IAutoMovieVector3 => ({
    x: side === "left" ? parts.out : -parts.out,
    y: parts.up,
    z: parts.forward,
  });
  const place: IAutoMovieVector3 = direct(hilt);
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    x: { from: shoulder, shares: { upperArm: place.x, forearm: place.x } },
    y: { from: shoulder, shares: { upperArm: place.y, forearm: place.y } },
    z: { from: shoulder, shares: { upperArm: place.z, forearm: place.z } },
    facing: { y: direct(point), z: direct(edge) },
  };
}

function enGardeParams(
  blade: string,
  duration: number = 1,
): SceneBuildTypes.ActionParams<"enGarde"> {
  const raise: number = Math.min(0.5, duration * 0.6);
  return {
    blade,
    side: "right",
    goal: guardGoal("middle"),
    raise,
    hold: Math.max(0.1, duration - raise),
  };
}

function fencingGuardParams(
  blade: string,
  guard: IAutoMovieMotionHumanSwordGuard.Guard,
  duration: number = 1,
): SceneBuildTypes.ActionParams<"fencingGuard"> {
  const raise: number = Math.min(0.5, duration * 0.6);
  return {
    blade,
    side: "right",
    guard,
    goal: guardGoal(guard),
    raise,
    hold: Math.max(0.1, duration - raise),
  };
}

/** Parried attack target standing a forearm short of the defender's region. */
function parriedTarget(
  entity: string,
  region: AutoMovieHumanoidRegion,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: site(entity, region),
    axes: "world",
    toward: { type: "root" },
    z: { shares: { forearm: 1 } },
  };
}

/** Fencing advance or retreat with explicit foot goals and 3 deg trunk follow. */
function fencingStep(
  direction: "forward" | "back",
  distance: number,
): SceneBuildTypes.ActionParams<"stageBladeFootwork"> {
  const first: AutoMovieHumanSide = direction === "forward" ? "left" : "right";
  const follow: AutoMovieHumanSide = first === "left" ? "right" : "left";
  const signed: number = direction === "forward" ? distance : -distance;
  const stepGoal = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget => ({
    type: "proportional",
    of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    axes: "stance",
    z: { metres: signed },
  });
  return {
    first,
    firstGoal: stepGoal(first),
    followGoal: stepGoal(follow),
    lift: 0.05,
    firstSeconds: 0.19,
    between: 0.05,
    followSeconds: 0.18,
    hold: 0.1,
    propCue: "firstSettle",
    trunk: {
      type: "trunkLean",
      props: {
        start: "firstLift",
        end: "followSettle",
        rise: { start: "firstLift", end: "firstSettle" },
        fall: { start: "followLift", end: "followSettle" },
        toward: { type: "heading", azimuth: 0 },
        angle: 3,
        share: "spine",
      },
    },
  };
}

/** Lunge footwork operand shared by longsword feint and riposte. */
function lungeFootwork(travel: number): IAutoMovieMotionHumanOperand {
  return AutoMovieMotionHumanStep.lunge({
    side: "left",
    travel,
    start: "strokeStart",
    time: "stroke",
    back: "end",
  });
}

/** Partner parry or bind meeting the incoming blade's foible (5/6) on own forte (1/6). */
function partnerParry(
  blade: string,
  performer: string,
  action: string,
  hold: number,
): SceneBuildTypes.ActionParams<"parry"> {
  return {
    blade,
    side: "right",
    axis: { from: "grip", to: "point", edge: "edge" },
    along: 1 / 6,
    line: { against: { performer, action }, share: 5 / 6 },
    approach: 0.3,
    hold,
  };
}

/** Protective cover fist goal in front of the face during a startle. */
function flinchCover(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: { type: "site", site: "face" },
      x: { shares: { hand: side === "left" ? 0.5 : -0.5 } },
      y: { shares: { forearmRadius: 1, hand: 0.5 } },
      facing: { z: { x: 0, y: 0, z: -1 }, y: { x: 0, y: 1, z: 0 } },
    },
    align: "contact",
    track: "live",
  };
}

/** Front-sight poses in the eye-to-target sight line frame. */
const FIREARM_POSES: Readonly<
  Record<"aim" | "highReady" | "lowReady" | "recoil", IAutoMovieRigidTransform>
> = {
  aim: {
    position: { x: 0, y: 0.55, z: 0 },
    rotation: { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2, w: 0 },
  },
  highReady: {
    position: { x: 0, y: 0.3, z: -0.25 },
    rotation: {
      x: 0,
      y: Math.sin(Math.PI / 8),
      z: Math.cos(Math.PI / 8),
      w: 0,
    },
  },
  lowReady: {
    position: { x: 0, y: 0.25, z: -0.6 },
    rotation: {
      x: 0,
      y: Math.sin((3 * Math.PI) / 8),
      z: Math.cos((3 * Math.PI) / 8),
      w: 0,
    },
  },
  recoil: {
    position: { x: 0, y: 0.52, z: 0.02 },
    rotation: {
      x: 0,
      y: Math.sin((2 * Math.PI) / 9),
      z: Math.cos((2 * Math.PI) / 9),
      w: 0,
    },
  },
};

/** Front-sight frame on the right eye's line to a target frame. */
function sightGoal(
  carriage: "aim" | "highReady" | "lowReady" | "recoil",
  toward: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: {
      type: "aimed",
      at: { type: "link", link: "rightEye" },
      toward,
      roll: {
        type: "world",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
        },
      },
    },
    transform: FIREARM_POSES[carriage],
  };
}

/** The combat scenes of the lexicon's blade, stage-fight and firearm families. */
export const SCENES_FIGHT: readonly IScene[] = [
  scene(
    {
      id: "longsword-duel",
      title: "Longsword duel",
      summary:
        "Two fencers draw their longswords from the hip and fight in the German school: guards from the roof and in plough, an advance and a lunge met by a parry at its instant, a wind met in a bind, a feint and a riposte, the guard in ox and a retreat, a void step back and the fool.",
      setting: "combat",
      roles: { red: "fencer", blu: "fencer" },
      needs: [],
      view: "side",
      skill: "novice",
      featured: 7,
    },
    "duel",
    [
      person("red", "m1", 0, 0, 0, [
        act("pickUp", {
          prop: "swordR",
          handle: "grip",
          hand: "right",
          lift: 0.15,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
          use: SceneBuild.BLADE_USE,
        }),
        act("enGarde", enGardeParams("swordR")),
        act("fencingGuard", fencingGuardParams("swordR", "shoulder")),
        act("stageBladeFootwork", fencingStep("forward", STEP)),
        act(
          "lunge",
          {
            blade: "swordR",
            side: "right",
            lead: "left",
            travel: STEP,
            target: parriedTarget("blu", "chestLeft"),
            outcome: { type: "extend" },
            speed: 3,
            through: { x: 0, y: 0, z: -1 },
            delivery: 0.35,
            follow: 0,
            followSeconds: 0,
            recovery: 0.45,
          },
          { anchor: "lunge" },
        ),
        act(
          "thrust",
          {
            blade: "swordR",
            side: "right",
            target: parriedTarget("blu", "chestRight"),
            outcome: { type: "extend" },
            speed: 3,
            through: { x: 0, y: 0, z: -1 },
            delivery: 0.35,
            follow: 0,
            followSeconds: 0,
            recovery: 0.45,
          },
          { anchor: "wind" },
        ),
        // Hold the mark through the partner's feint and reply before retreating.
        act("fencingGuard", fencingGuardParams("swordR", "ox", 4)),
        act("stageBladeFootwork", fencingStep("back", STEP)),
      ]),
      person("blu", "m2", 0, 2.2, 180, [
        act("pickUp", {
          prop: "swordB",
          handle: "grip",
          hand: "right",
          lift: 0.15,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
          use: SceneBuild.BLADE_USE,
        }),
        act("enGarde", enGardeParams("swordB")),
        act("fencingGuard", fencingGuardParams("swordB", "middle")),
        act(
          "parry",
          partnerParry("swordB", "red", "lunge", 0.25),
          { sync: { of: "lunge", align: "stroke" } },
        ),
        act(
          "bind",
          partnerParry("swordB", "red", "wind", 0.5),
          { sync: { of: "wind", align: "stroke" } },
        ),
        act("fencingCut", {
          blade: "swordB",
          side: "right",
          from: "above",
          target: site("red", "shoulderLeft"),
          outcome: { type: "feint", share: 0.5 },
          speed: 8,
          through: { x: 0, y: -1, z: 0 },
          swing: 110,
          windup: { target: guardGoal("high") },
          windupSeconds: 0.22,
          delivery: 0.26,
          follow: 0,
          followSeconds: 0,
          recovery: 0.35,
          footwork: lungeFootwork(STEP),
        }),
        act("riposte", {
          blade: "swordB",
          side: "right",
          target: site("red", "chestRight"),
          outcome: { type: "land" },
          speed: 3,
          through: { x: 0, y: 0, z: -1 },
          delivery: 0.35,
          follow: 0.04,
          followSeconds: 0.05,
          recovery: 0.45,
          footwork: lungeFootwork(STEP),
        }),
        act("stageBladeFootwork", fencingStep("back", 0.3)),
        act("fencingGuard", fencingGuardParams("swordB", "low")),
      ]),
    ],
    [
      sheathed("swordR", "longsword", "red", "left"),
      sheathed("swordB", "longsword", "blu", "left"),
    ],
  ),
  scene(
    {
      id: "bar-fight",
      title: "Bar fight",
      summary:
        "A stage fight between two brawlers: a grab and a headlock, a shove and the stumble back, a slap and the head turned by it, each reaction at its blow's contact, a mimed bat swing ducked and dodged at its instant, and a bystander who startles and dives for cover.",
      setting: "combat",
      roles: { joe: "brawler", mac: "brawler", ned: "bystander" },
      needs: [],
    },
    "bar-fight",
    [
      person("joe", "m2", 0, 0, 0, [
        act(
          "grab",
          {
            approach: 0.35,
            hold: 0.4,
            withdraw: 0.35,
            side: "left",
            target: site("mac", "upperArmRight"),
          },
          { anchor: "grab" },
        ),
        act("headlock", {
          approach: 0.4,
          hold: 0.8,
          withdraw: 0.4,
          partner: "mac",
          side: "right",
          neck: "neckLeft",
          backOfHead: "headBack",
        }),
        // Mac steps away at contact. Watch him recover and return to his mark.
        act(
          "shove",
          {
            approach: 0.3,
            hold: 0,
            withdraw: 0.35,
            hand: "right",
            target: site("mac", "sternum"),
          },
          { anchor: "shove" },
        ),
        act("look", {
          target: site("mac", "face"),
          recruit: "auto",
          track: "live",
          hanging: ["left", "right"],
          rise: 0.3,
          hold: 3.4,
          fall: 0.3,
        }),
        act(
          "slap",
          {
            approach: 0.3,
            hold: 0.12,
            withdraw: 0.35,
            hand: "right",
            target: site("mac", "cheekLeft"),
          },
          { anchor: "slap" },
        ),
        act(
          "clubSwing",
          {
            side: "right",
            target: site("mac", "shoulderLeft"),
            outcome: { type: "land" },
            speed: 7,
            swing: 110,
            windup: {
              target: {
                type: "proportional",
                of: { type: "link", link: "rightUpperArm" },
                axes: "heading",
                x: { shares: { upperArm: -0.6 } },
                z: { shares: { forearm: 0.4 } },
              },
            },
            windupSeconds: 0.25,
            delivery: 0.25,
            follow: 0.08,
            followSeconds: 0.08,
            recovery: 0.4,
          },
          { anchor: "swing" },
        ),
      ]),
      person("mac", "m1", 0, MAC_MARK, 180, [
        act(
          "grabbed",
          {
            target: at("joe", "palmLeft"),
            rise: 0.12,
            hold: 0.15,
            recover: 0.45,
            lean: 11.25,
            shift: 0.05,
          },
          { sync: { of: "grab" } },
        ),
        act(
          "shoved",
          { target: at("joe", "palmRight"), speed: 0.8 },
          { sync: { of: "shove" } },
        ),
        act("walk", { to: to(0, MAC_MARK), face: 180, pace: AutoMovieMotionHumanPace.FAST }),
        act(
          "slapped",
          {
            target: at("joe", "palmRight"),
            rise: 0.12,
            hold: 0.15,
            recover: 0.45,
            yaw: 45,
            roll: 8,
          },
          { sync: { of: "slap" } },
        ),
        act(
          "duck",
          {
            depth: { type: "knee", degrees: 75 },
            pitch: 30,
            descend: 0.35,
            hold: 0.3,
            ascend: 0.35,
          },
          { sync: { of: "swing", offset: -0.2 } },
        ),
        act("dodge", { side: "right", length: 0.14, leadSeconds: 0.25, followSeconds: 0.25 }),
      ]),
      person("ned", "f1", 2, 1, 270, [
        act("startle", {
          rise: 0.2,
          recover: 0.4,
          lean: 11.25,
          duck: 15,
          shift: 0.03,
          left: flinchCover("left"),
          right: flinchCover("right"),
        }),
        act("diveForCover", { kneel: 1.2, stage: 1.2, hold: 1, from: "standing" }),
      ]),
    ],
  ),
  scene(
    {
      id: "standoff",
      title: "Standoff",
      summary:
        "Two gunmen face each other across a saloon: one takes a handgun off the bar, brings it to high ready, takes aim and fires one shot; the other takes his own off the far bar, holds at high ready, lays it down and surrenders.",
      setting: "combat",
      roles: { gun: "gunman", ace: "gunman" },
      needs: [],
      view: "side",
    },
    "standoff",
    [
      person("gun", "m1", 0, 0, 0, [
        act("draw", { prop: "pistol", hand: "right", lift: 0.15, reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("present", {
          gun: "pistol",
          hand: "right",
          goal: sightGoal("highReady", site("ace", "sternum")),
          raise: 0.7,
          hold: 1,
        }),
        act("present", {
          gun: "pistol",
          hand: "right",
          goal: sightGoal("aim", site("ace", "sternum")),
          raise: 0.7,
          hold: 1,
        }),
        act("fire", {
          gun: "pistol",
          hand: "right",
          goal: sightGoal("aim", site("ace", "sternum")),
          recoil: sightGoal("recoil", site("ace", "sternum")),
          press: 0.1,
          rise: 0.07,
          recover: 0.25,
        }),
      ]),
      person("ace", "m2", 0, 6, 180, [
        act("draw", { prop: "pistolB", hand: "right", lift: 0.15, reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("present", {
          gun: "pistolB",
          hand: "right",
          goal: sightGoal("highReady", site("gun", "sternum")),
          raise: 0.7,
          hold: 1.5,
        }),
        act("holster", {
          type: "world",
          prop: "pistolB",
          hand: "right",
          to: { x: 0.18, y: SceneBuild.COUNTER_TOP, z: 5.7 },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        act("surrender", { raise: 0.6, hold: 1.2 }),
      ]),
    ],
    [
      ...counter("bar", "pistol", "createHandgun", "fullSize", 0, 0, {
        model: "g17", triggerTravel: 0.0125, gripDepth: 0.052,
      }),
      object("farBar", "createTable", "counter", 0, 5.47, 0, 0, { length: 1.8, mass: 65 }),
      object(
        "pistolB",
        "createHandgun",
        "fullSize",
        0.18,
        5.7,
        180,
        SceneBuild.COUNTER_TOP,
        { model: "g17", triggerTravel: 0.0125, gripDepth: 0.052 },
      ),
    ],
  ),
  scene(
    {
      id: "firing-range",
      title: "Firing range",
      summary:
        "Three shooters each take a handgun off their bench: low ready, an aim, a shot, the support palm pressed once to the magazine well, and high ready.",
      setting: "combat",
      roles: { f1: "shooter", f2: "shooter", f3: "shooter" },
      needs: [],
      skill: "novice",
    },
    "range",
    [-2.2, 0, 2.2].map(
      (x: number, i: number): SceneBuild.Performer => {
        const gun: string = `gun${i + 1}`;
        const mark: IAutoMovieMotionFrameTarget = {
          type: "world",
          transform: {
            position: { x, y: 1.4, z: 10 },
            rotation: IDENTITY_ROTATION,
          },
        };
        return person(`f${i + 1}`, ["m1", "f1", "m2"][i]!, x, 0, 0, [
          act("draw", { prop: gun, hand: "right", lift: 0.15, reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
          act("present", {
            gun,
            hand: "right",
            goal: sightGoal("lowReady", mark),
            raise: 0.7,
            hold: 1,
          }),
          act("present", {
            gun,
            hand: "right",
            goal: sightGoal("aim", mark),
            raise: 0.7,
            hold: 1,
          }),
          act("fire", {
            gun,
            hand: "right",
            goal: sightGoal("aim", mark),
            recoil: sightGoal("recoil", mark),
            press: 0.1,
            rise: 0.07,
            recover: 0.25,
          }),
          act("touch", {
            approach: 0.35,
            hold: 0.25,
            withdraw: 0.35,
            hands: [
              {
                side: "left",
                surface: "palm",
                shape: "flat",
                target: { type: "site", entity: gun, site: "magazine" },
              },
            ],
          }),
          act("present", {
            gun,
            hand: "right",
            goal: sightGoal("highReady", mark),
            raise: 0.7,
            hold: 1,
          }),
        ]);
      },
    ),
    [-2.2, 0, 2.2].flatMap(
      (x: number, i: number): IPlaygroundComposition.IObject[] =>
        counter(
          `bench${i + 1}`,
          `gun${i + 1}`,
          "createHandgun",
          "compact",
          x,
          0,
          { model: "g19", triggerTravel: 0.0125, gripDepth: 0.05 },
        ),
    ),
  ),
];
