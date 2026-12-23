import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanSword,
} from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { ScenePistol } from "./ScenePistol";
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

/** A blade held in the right hand. */
function wielded(blade: string): { blade: string; side: AutoMovieHumanSide } {
  return { blade, side: "right" };
}

/** A cut at nobody along a named line with a blade in the right hand. */
function drillCut(
  blade: string,
  from: IAutoMovieMotionHumanSword.Line,
  handle?: string,
): SceneBuildTypes.ActionParams<"fencingCut"> {
  return { ...wielded(blade), from, ...(handle === undefined ? {} : { handle }) };
}

/** A blow at nobody with the bare left fist, along a named line. */
function drillFist(from: IAutoMovieMotionHumanSword.Line): SceneBuildTypes.ActionParams<"fencingCut"> {
  return { side: "left", from };
}

/** A step of a drill, the left foot in front. */
function drillStep(
  direction: "forward" | "back" | "right",
): SceneBuildTypes.ActionParams<"stageBladeFootwork"> {
  return { direction, lead: "left" };
}

/** Handgun presentation downrange to aim, high ready or low ready. */
function presentParams(
  carriage: "aim" | "highReady" | "lowReady",
  hold: number = 1,
): SceneBuildTypes.ActionParams<"present"> {
  return {
    gun: "gun",
    hand: "right",
    goal: ScenePistol.sight(carriage, DOWNRANGE),
    raise: 0.7,
    hold,
  };
}

/** Single handgun shot downrange with recoil rise and recovery. */
const FIRE_DOWNRANGE: SceneBuildTypes.ActionParams<"fire"> = {
  gun: "gun",
  hand: "right",
  goal: ScenePistol.sight("aim", DOWNRANGE),
  recoil: ScenePistol.sight("recoil", DOWNRANGE),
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
          act("fencingCut", drillCut("swordA", "belowBackhand")),
          act("strikeCut", wielded("swordA")),
          act("fencingCut", drillCut("swordA", "forehand")),
          act("thrust", wielded("swordA")),
          act("thrust", wielded("swordA")),
          act("fencingCut", drillCut("swordA", "backhand")),
          act("stageBladeFootwork", drillStep("right")),
          act("fencingGuard", { ...wielded("swordA"), guard: "shoulder", raise: 0.35, hold: 0.25 }),
          act("strikeCut", wielded("swordA")),
          act("fencingCut", drillCut("swordA", "backhand")),
          act("stageBladeFootwork", drillStep("back")),
          act("fencingGuard", { ...wielded("swordA"), guard: "low", raise: 0.35, hold: 0.25 }),
          sheathe("swordA", "scabbardA"),
        ]),
        person("ben", "f1", 0.8, 0, 0, [
          ...drawn("swordB", "scabbardB"),
          act("fencingGuard", { ...wielded("swordB"), guard: "middle", hold: 0.5 }),
          act("parry", wielded("swordB")),
          act("thrust", wielded("swordB")),
          act("fencingCut", drillCut("swordB", "above")),
          act("parry", wielded("swordB")),
          act("thrust", wielded("swordB")),
          act("stageBladeFootwork", drillStep("back")),
          act("fencingGuard", { ...wielded("swordB"), guard: "shoulder", raise: 0.35, hold: 0.25 }),
          act("strikeCut", wielded("swordB")),
          act("stageBladeFootwork", drillStep("forward")),
          act("parry", wielded("swordB")),
          act("thrust", wielded("swordB")),
          act("fencingCut", drillCut("swordB", "forehand")),
          act("stageBladeFootwork", drillStep("back")),
          act("fencingGuard", { ...wielded("swordB"), guard: "low", raise: 0.35, hold: 0.25 }),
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
          act("enGarde", { ...wielded("knife"), raise: 0.35, hold: 0.25 }),
          act("fencingCut", drillCut("knife", "forehand")),
          act("fencingCut", drillCut("knife", "backhand")),
          act("thrust", wielded("knife")),
          act("stageBladeFootwork", drillStep("forward")),
          act("fencingCut", drillCut("knife", "forehand")),
          act("thrust", wielded("knife")),
          act("stageBladeFootwork", drillStep("right")),
          act("fencingCut", drillCut("knife", "backhand")),
          act("thrust", wielded("knife")),
          act("stageBladeFootwork", drillStep("back")),
          act("fencingCut", drillCut("knife", "forehand")),
          act("fencingCut", drillCut("knife", "backhand")),
          act("thrust", wielded("knife")),
          act("stageBladeFootwork", drillStep("back")),
          act("fencingCut", drillCut("knife", "forehand")),
          act("thrust", wielded("knife")),
          act("stageBladeFootwork", drillStep("forward")),
          act("fencingCut", drillCut("knife", "backhand")),
          act("thrust", wielded("knife")),
          act("fencingCut", drillCut("knife", "forehand")),
          act("enGarde", { ...wielded("knife"), hold: 0.5 }),
          sheathe("knife", "sheathC"),
        ]),
        person("dee", "f2", 0.8, 0, 0, [
          ...drawn("dagger", "sheathD", "reverseGrip"),
          act("fencingCut", drillCut("dagger", "above", "reverseGrip")),
          act("fencingCut", drillFist("above")),
          act("stageBladeFootwork", drillStep("forward")),
          act("fencingCut", drillCut("dagger", "above", "reverseGrip")),
          act("fencingCut", drillFist("above")),
          act("fencingCut", drillCut("dagger", "above", "reverseGrip")),
          act("stageBladeFootwork", drillStep("right")),
          act("fencingCut", drillFist("above")),
          act("fencingCut", drillCut("dagger", "above", "reverseGrip")),
          act("fencingCut", drillFist("above")),
          act("stageBladeFootwork", drillStep("back")),
          act("fencingCut", drillCut("dagger", "above", "reverseGrip")),
          act("fencingCut", drillFist("above")),
          act("fencingCut", drillCut("dagger", "above", "reverseGrip")),
          act("stageBladeFootwork", drillStep("back")),
          act("fencingCut", drillCut("dagger", "above", "reverseGrip")),
          act("fencingCut", drillFist("above")),
          act("stageBladeFootwork", drillStep("forward")),
          act("fencingCut", drillCut("dagger", "above", "reverseGrip")),
          act("fencingCut", drillFist("above")),
          act("fencingCut", drillCut("dagger", "above", "reverseGrip")),
          act("fencingCut", drillFist("above")),
          act("fencingCut", drillCut("dagger", "above", "reverseGrip")),
          act("fencingCut", drillFist("forehand")),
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
        /** @todo Waits for a handgun whose magazine is a thing of its own. Then the hand takes the empty one out and seats a full one, in place of this touch. */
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
