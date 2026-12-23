import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";

const {
  act,
  carrier,
  drawn,
  object,
  person,
  scene,
  seated,
  sheathe,
}: typeof SceneBuild = SceneBuild;

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

/** The range-counter shooter's mark downrange: a point at chest height ten metres ahead, world. */
const DOWNRANGE: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: {
    position: { x: 0, y: 1.4, z: 10 },
    rotation: IDENTITY_ROTATION,
  },
};

/** Front-sight poses in the eye-to-target sight line frame (aim, high ready, low ready, recoil). */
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

/** Front-sight frame on the right eye's line to a downrange target. */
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

/** Meyer 1570 cut line directions across the target plane. */
const CUT_LINES: Readonly<
  Record<IAutoMovieMotionHumanSword.Line, Readonly<Record<"out" | "up", number>>>
> = {
  above: { out: 0, up: 1 },
  aboveForehand: { out: Math.SQRT1_2, up: Math.SQRT1_2 },
  forehand: { out: 1, up: 0 },
  belowForehand: { out: Math.SQRT1_2, up: -Math.SQRT1_2 },
  below: { out: 0, up: -1 },
  belowBackhand: { out: -Math.SQRT1_2, up: -Math.SQRT1_2 },
  backhand: { out: -1, up: 0 },
  aboveBackhand: { out: -Math.SQRT1_2, up: Math.SQRT1_2 },
};

/** Solo drill target directly ahead of the chest at arm's reach. */
const DRILL_TARGET: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  z: { shares: { upperArm: 0.9, forearm: 0.9 } },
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

/** Named fencing guard with total duration split between raise and hold. */
function guardParams(
  blade: string,
  guard: IAutoMovieMotionHumanSwordGuard.Guard = "middle",
  duration: number = 1,
): SceneBuildTypes.ActionParams<"fencingGuard"> {
  const raise: number = Math.min(0.5, duration * 0.6);
  const hold: number = Math.max(0.1, duration - raise);
  return {
    blade,
    side: "right",
    guard,
    goal: guardGoal(guard),
    raise,
    hold,
  };
}

/** Middle en garde hold for a drill blade. */
function enGardeParams(
  blade: string,
  duration: number = 1,
): SceneBuildTypes.ActionParams<"enGarde"> {
  const raise: number = Math.min(0.5, duration * 0.6);
  const hold: number = Math.max(0.1, duration - raise);
  return {
    blade,
    side: "right",
    goal: guardGoal("middle"),
    raise,
    hold,
  };
}

/** Windup frame for a solo cut along a named line. */
function cutWindup(
  from: IAutoMovieMotionHumanSword.Line,
  side: AutoMovieHumanSide,
): { target: IAutoMovieMotionFrameTarget } {
  const line = CUT_LINES[from];
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: `${side}UpperArm`,
  };
  const out: number = side === "left" ? line.out : -line.out;
  return {
    target: {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { from: shoulder, shares: { upperArm: out * 0.6 } },
      y: { from: shoulder, shares: { upperArm: line.up * 0.5 } },
      z: { from: shoulder, shares: { forearm: 0.4 } },
    },
  };
}

/** Solo fencing cut with a blade or bare hand along a named line. */
function fencingCutParams(
  options: {
    blade?: string;
    handle?: string;
    side?: AutoMovieHumanSide;
    from?: IAutoMovieMotionHumanSword.Line;
    tip?: string;
  },
): SceneBuildTypes.ActionParams<"fencingCut"> {
  const side: AutoMovieHumanSide = options.side ?? "right";
  const from: IAutoMovieMotionHumanSword.Line = options.from ?? "above";
  const line = CUT_LINES[from];
  return {
    ...(options.blade === undefined ? {} : { blade: options.blade }),
    ...(options.handle === undefined ? {} : { handle: options.handle }),
    ...(options.tip === undefined ? {} : { tip: options.tip }),
    side,
    from,
    target: DRILL_TARGET,
    outcome: { type: "extend" },
    speed: 8,
    through: {
      x: side === "right" ? -line.out : line.out,
      y: -line.up,
      z: 0,
    },
    swing: 110,
    windup: cutWindup(from, side),
    windupSeconds: 0.22,
    delivery: 0.26,
    follow: 0.06,
    followSeconds: 0.06,
    recovery: 0.4,
  };
}

/** Overhead descending solo cut (`AutoMovieMotionHumanStrike.cut`). */
function strikeCutParams(
  blade: string,
): SceneBuildTypes.ActionParams<"strikeCut"> {
  return {
    blade,
    side: "right",
    target: DRILL_TARGET,
    outcome: { type: "extend" },
    speed: 8,
    swing: 110,
    windup: cutWindup("above", "right"),
    windupSeconds: 0.22,
    delivery: 0.26,
    follow: 0.06,
    followSeconds: 0.06,
    recovery: 0.4,
  };
}

/** Solo forward thrust along the line. */
function thrustParams(blade: string): SceneBuildTypes.ActionParams<"thrust"> {
  return {
    blade,
    side: "right",
    target: DRILL_TARGET,
    outcome: { type: "extend" },
    speed: 3,
    through: { x: 0, y: 0, z: -1 },
    delivery: 0.35,
    follow: 0.05,
    followSeconds: 0.05,
    recovery: 0.45,
  };
}

/** Fixed high-outside drill parry closing the line. */
function drillParryParams(
  blade: string,
  hold: number = 0.3,
): SceneBuildTypes.ActionParams<"parry"> {
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: "rightUpperArm",
  };
  return {
    blade,
    side: "right",
    axis: { from: "grip", to: "point", edge: "edge" },
    along: 0,
    line: {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { shares: { chestBreadth: -0.5 } },
      y: { from: shoulder, shares: { upperArm: -1 } },
      z: { from: shoulder, shares: { forearm: 1 } },
      facing: {
        z: { x: 0, y: 1, z: 0 },
        y: { x: -1, y: 0, z: 0 },
      },
    },
    approach: 0.35,
    hold,
  };
}

/** Fencing footwork step (0.14 of stature travel, 0.55 s cadence, 3 deg trunk follow). */
function bladeFootworkParams(
  direction: "forward" | "back" | "right",
): SceneBuildTypes.ActionParams<"stageBladeFootwork"> {
  const first: AutoMovieHumanSide = direction === "forward" ? "left" : "right";
  const follow: AutoMovieHumanSide = first === "left" ? "right" : "left";
  const axis: "x" | "z" = direction === "right" ? "x" : "z";
  const share: number = direction === "forward" ? 0.14 : -0.14;
  const stepGoal = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget => ({
    type: "proportional",
    of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    axes: "stance",
    [axis]: { shares: { stature: share } },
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

/** Handgun presentation downrange to aim, high ready or low ready. */
function presentParams(
  carriage: "aim" | "highReady" | "lowReady",
  hold: number = 1,
): SceneBuildTypes.ActionParams<"present"> {
  return {
    gun: "gun",
    hand: "right",
    goal: sightGoal(carriage, DOWNRANGE),
    raise: 0.7,
    hold,
  };
}

/** Single handgun shot downrange with recoil rise and recovery. */
const FIRE_DOWNRANGE: SceneBuildTypes.ActionParams<"fire"> = {
  gun: "gun",
  hand: "right",
  goal: sightGoal("aim", DOWNRANGE),
  recoil: sightGoal("recoil", DOWNRANGE),
  press: 0.1,
  rise: 0.07,
  recover: 0.25,
};

/** The combat scenes of the lexicon's blade, sword, melee and firearm-handling rows: two drills and a handgun drawn, reloaded and put back. */
export const SCENES_BLADES: readonly IScene[] = [
  SceneBuild.lazyScene(
    {
      id: "sword-drill",
      title: "Sword drill",
      summary:
        "Two fencers draw arming swords from their scabbards, drill cuts, thrusts and guards side by side, and sheathe them.",
      setting: "combat",
      roles: { ari: "fencer", ben: "fencer" },
      needs: [],
    },
    (compiler) => scene(
      {
        id: "sword-drill",
        title: "Sword drill",
        summary:
          "Two fencers draw arming swords from their scabbards, drill cuts, thrusts and guards side by side, and sheathe them.",
        setting: "combat",
        roles: { ari: "fencer", ben: "fencer" },
        needs: [],
      },
      "sword-drill",
      [
        person("ari", "m1", -0.8, 0, 0, [
          ...drawn("swordA", "scabbardA"),
          act("fencingCut", fencingCutParams({ blade: "swordA", from: "belowBackhand" })),
          act("strikeCut", strikeCutParams("swordA")),
          act("fencingCut", fencingCutParams({ blade: "swordA", from: "forehand" })),
          act("thrust", thrustParams("swordA")),
          act("thrust", thrustParams("swordA")),
          act("fencingCut", fencingCutParams({ blade: "swordA", from: "backhand" })),
          act("stageBladeFootwork", bladeFootworkParams("right")),
          act("fencingGuard", guardParams("swordA", "shoulder", 0.6)),
          act("strikeCut", strikeCutParams("swordA")),
          act("fencingCut", fencingCutParams({ blade: "swordA", from: "backhand" })),
          act("stageBladeFootwork", bladeFootworkParams("back")),
          act("fencingGuard", guardParams("swordA", "low", 0.6)),
          sheathe("swordA", "scabbardA"),
        ]),
        person("ben", "f1", 0.8, 0, 0, [
          ...drawn("swordB", "scabbardB"),
          act("fencingGuard", guardParams("swordB")),
          act("parry", drillParryParams("swordB", 0)),
          act("thrust", thrustParams("swordB")),
          act("fencingCut", fencingCutParams({ blade: "swordB" })),
          act("parry", drillParryParams("swordB")),
          act("thrust", thrustParams("swordB")),
          act("stageBladeFootwork", bladeFootworkParams("back")),
          act("fencingGuard", guardParams("swordB", "shoulder", 0.6)),
          act("strikeCut", strikeCutParams("swordB")),
          act("stageBladeFootwork", bladeFootworkParams("forward")),
          act("parry", drillParryParams("swordB")),
          act("thrust", thrustParams("swordB")),
          act("fencingCut", fencingCutParams({ blade: "swordB", from: "forehand" })),
          act("stageBladeFootwork", bladeFootworkParams("back")),
          act("fencingGuard", guardParams("swordB", "low", 0.6)),
          sheathe("swordB", "scabbardB"),
        ]),
      ],
      [
        carrier("scabbardA", "scabbard", "ari", "right", 15, 0.065, {
          blade: "knight", thickness: 0.02, wall: 0.004, throat: 0.05, throatLip: 0.006, mass: 0.45,
        }, compiler),
        seated("swordA", "armingSword", "scabbardA", "knight"),
        carrier("scabbardB", "scabbard", "ben", "right", 15, 0.065, {
          blade: "poitiers", thickness: 0.02, wall: 0.004, throat: 0.05, throatLip: 0.006, mass: 0.45,
        }, compiler),
        seated("swordB", "armingSword", "scabbardB", "poitiers"),
      ],
    ),
  ),
  SceneBuild.lazyScene(
    {
      id: "knife-drill",
      title: "Knife drill",
      summary:
        "Two trainees draw blades from their sheaths, drill slashes and stabs while advancing, traversing and retreating, and sheathe them.",
      setting: "combat",
      roles: { cal: "trainee", dee: "trainee" },
      needs: [],
    },
    (compiler) => scene(
      {
        id: "knife-drill",
        title: "Knife drill",
        summary:
          "Two trainees draw blades from their sheaths, drill slashes and stabs while advancing, traversing and retreating, and sheathe them.",
        setting: "combat",
        roles: { cal: "trainee", dee: "trainee" },
        needs: [],
      },
      "knife-drill",
      [
        person("cal", "m2", -0.8, 0, 0, [
          ...drawn("knife", "sheathC"),
          act("enGarde", enGardeParams("knife", 0.6)),
          act("fencingCut", fencingCutParams({ blade: "knife", from: "forehand" })),
          act("fencingCut", fencingCutParams({ blade: "knife", from: "backhand" })),
          act("thrust", thrustParams("knife")),
          act("stageBladeFootwork", bladeFootworkParams("forward")),
          act("fencingCut", fencingCutParams({ blade: "knife", from: "forehand" })),
          act("thrust", thrustParams("knife")),
          act("stageBladeFootwork", bladeFootworkParams("right")),
          act("fencingCut", fencingCutParams({ blade: "knife", from: "backhand" })),
          act("thrust", thrustParams("knife")),
          act("stageBladeFootwork", bladeFootworkParams("back")),
          act("fencingCut", fencingCutParams({ blade: "knife", from: "forehand" })),
          act("fencingCut", fencingCutParams({ blade: "knife", from: "backhand" })),
          act("thrust", thrustParams("knife")),
          act("stageBladeFootwork", bladeFootworkParams("back")),
          act("fencingCut", fencingCutParams({ blade: "knife", from: "forehand" })),
          act("thrust", thrustParams("knife")),
          act("stageBladeFootwork", bladeFootworkParams("forward")),
          act("fencingCut", fencingCutParams({ blade: "knife", from: "backhand" })),
          act("thrust", thrustParams("knife")),
          act("fencingCut", fencingCutParams({ blade: "knife", from: "forehand" })),
          act("enGarde", enGardeParams("knife", 1)),
          sheathe("knife", "sheathC"),
        ]),
        person("dee", "f2", 0.8, 0, 0, [
          ...drawn("dagger", "sheathD", "reverseGrip"),
          act("fencingCut", fencingCutParams({ blade: "dagger", handle: "reverseGrip", from: "above" })),
          act("fencingCut", fencingCutParams({ side: "left", from: "above", tip: "strike" })),
          act("stageBladeFootwork", bladeFootworkParams("forward")),
          act("fencingCut", fencingCutParams({ blade: "dagger", handle: "reverseGrip", from: "above" })),
          act("fencingCut", fencingCutParams({ side: "left", from: "above", tip: "strike" })),
          act("fencingCut", fencingCutParams({ blade: "dagger", handle: "reverseGrip", from: "above" })),
          act("stageBladeFootwork", bladeFootworkParams("right")),
          act("fencingCut", fencingCutParams({ side: "left", from: "above", tip: "strike" })),
          act("fencingCut", fencingCutParams({ blade: "dagger", handle: "reverseGrip", from: "above" })),
          act("fencingCut", fencingCutParams({ side: "left", from: "above", tip: "strike" })),
          act("stageBladeFootwork", bladeFootworkParams("back")),
          act("fencingCut", fencingCutParams({ blade: "dagger", handle: "reverseGrip", from: "above" })),
          act("fencingCut", fencingCutParams({ side: "left", from: "above", tip: "strike" })),
          act("fencingCut", fencingCutParams({ blade: "dagger", handle: "reverseGrip", from: "above" })),
          act("stageBladeFootwork", bladeFootworkParams("back")),
          act("fencingCut", fencingCutParams({ blade: "dagger", handle: "reverseGrip", from: "above" })),
          act("fencingCut", fencingCutParams({ side: "left", from: "above", tip: "strike" })),
          act("stageBladeFootwork", bladeFootworkParams("forward")),
          act("fencingCut", fencingCutParams({ blade: "dagger", handle: "reverseGrip", from: "above" })),
          act("fencingCut", fencingCutParams({ side: "left", from: "above", tip: "strike" })),
          act("fencingCut", fencingCutParams({ blade: "dagger", handle: "reverseGrip", from: "above" })),
          act("fencingCut", fencingCutParams({ side: "left", from: "above", tip: "strike" })),
          act("fencingCut", fencingCutParams({ blade: "dagger", handle: "reverseGrip", from: "above" })),
          act("fencingCut", fencingCutParams({ side: "left", from: "forehand", tip: "strike" })),
          sheathe("dagger", "sheathD"),
        ]),
      ],
      [
        carrier("sheathC", "sheath", "cal", "right", 0, 0.085, {
          blade: "knife", length: 0.34, width: 0.045, thickness: 0.016, wall: 0.004, throat: 0.04, throatLip: 0.006, mass: 0.1,
        }, compiler),
        {
          ...seated("knife", "knife", "sheathC"),
          params: { bladeLength: 0.178, bladeWidth: 0.031, hiltLength: 0.1236, balance: 0.01, mass: 0.32 },
        },
        carrier("sheathD", "sheath", "dee", "right", 0, 0.085, {
          blade: "dagger", length: 0.34, width: 0.045, thickness: 0.016, wall: 0.004, throat: 0.04, throatLip: 0.006, mass: 0.1,
        }, compiler),
        {
          ...seated("dagger", "dagger", "sheathD"),
          params: { bladeLength: 0.33, bladeWidth: 0.022, hiltLength: 0.145, balance: 0.015, mass: 0.35 },
        },
      ],
    ),
  ),
  scene(
    {
      id: "range-counter",
      title: "Range drill",
      summary:
        "A shooter takes a handgun from the counter, fires four pairs downrange and lays it down.",
      setting: "combat",
      roles: { eve: "shooter" },
      needs: [],
    },
    "range-counter",
    [
      person("eve", "m2", 0, 0.12, 0, [
        act("draw", { prop: "gun", hand: "right", lift: 0.15, reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("present", presentParams("lowReady")),
        act("present", presentParams("aim")),
        act("fire", FIRE_DOWNRANGE),
        act("fire", FIRE_DOWNRANGE),
        act("present", presentParams("highReady", 1)),
        act("present", presentParams("aim")),
        act("fire", FIRE_DOWNRANGE),
        act("fire", FIRE_DOWNRANGE),
        act("fire", FIRE_DOWNRANGE),
        act("fire", FIRE_DOWNRANGE),
        act("present", presentParams("lowReady")),
        act("present", presentParams("aim")),
        act("fire", FIRE_DOWNRANGE),
        act("fire", FIRE_DOWNRANGE),
        act("holster", {
          type: "world",
          prop: "gun",
          hand: "right",
          to: { x: -0.18, y: SceneBuild.COUNTER_TOP, z: 0.42 },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
      ]),
    ],
    [
      object("counter", "createTable", "counter", 0, 0.65, 180, 0, { length: 1.8, mass: 65 }),
      object(
        "gun",
        "createHandgun",
        "compact",
        -0.18,
        0.42,
        0,
        SceneBuild.COUNTER_TOP,
        { model: "g19", triggerTravel: 0.0125, gripDepth: 0.05 },
      ),
    ],
  ),
  scene(
    {
      id: "reload-drill",
      title: "Reload drill",
      summary:
        "A shooter takes a handgun from the range counter, presses the support palm once to the magazine well and lays the gun back down.",
      setting: "combat",
      roles: { fil: "shooter" },
      needs: [],
    },
    "reload-drill",
    [
      person("fil", "m2", 0, 0.12, 0, [
        act("draw", { prop: "gun", hand: "right", lift: 0.15, reach: 0.4, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("present", presentParams("lowReady")),
        act("touch", {
          approach: 0.35,
          hold: 0.25,
          withdraw: 0.35,
          hands: [
            {
              side: "left",
              surface: "palm",
              shape: "flat",
              target: { type: "site", entity: "gun", site: "magazine" },
            },
          ],
        }),
        act("holster", {
          type: "world",
          prop: "gun",
          hand: "right",
          to: { x: -0.18, y: SceneBuild.COUNTER_TOP, z: 0.42 },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
      ]),
    ],
    [
      object("counter", "createTable", "counter", 0, 0.65, 180, 0, { length: 1.8, mass: 65 }),
      object(
        "gun",
        "createHandgun",
        "compact",
        -0.18,
        0.42,
        0,
        SceneBuild.COUNTER_TOP,
        { model: "g19", triggerTravel: 0.0125, gripDepth: 0.05 },
      ),
    ],
  ),
];
