import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";
import { SCENE_GESTURES } from "./SCENE_GESTURES";
import { SceneFight } from "./SceneFight";

const { act, arm, at, mutual, person, scene, sheathed, staged }: typeof SceneBuild =
  SceneBuild;
const { BOXING, MISS, ORTHODOX, against, answer, hit, site }: typeof SceneFight = SceneFight;

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

/** A fencing step's length, metres: within what an advance and a retreat accept for every site body (the smallest takes up to 0.366). */
const STEP: number = 0.35;

/** The sabre of both fencers, metres. */
const SABRE = { bladeLength: 0.835, bladeWidth: 0.036, hiltLength: 0.135, balance: 0.14 } as const;

/** How far a kickboxer shuffles in one step, half shoulder widths: about half of a full step of the stance. */
const RING_STEP: number = 0.6;

/**
 * The longest a boxer covers up while the other's counters come in, seconds:
 * the last of those blows ends the guard, so this bounds the wait and times
 * nothing.
 */
const COVER_BOUND: number = 6;

/** Seconds a ducking fighter stays at the bottom of the crouch, centred on the passing swing. */
const DUCK_SECONDS: number = 0.2;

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
  duration: number,
): SceneBuildTypes.ActionParams<"enGarde"> {
  const raise: number = Math.min(0.5, duration * 0.5);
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
  duration: number,
): SceneBuildTypes.ActionParams<"fencingGuard"> {
  const raise: number = Math.min(0.5, duration * 0.5);
  return {
    blade,
    side: "right",
    guard,
    goal: guardGoal(guard),
    raise,
    hold: Math.max(0.1, duration - raise),
  };
}

/** Sabre advance or retreat (0.45 s cadence, 4 deg trunk follow). */
function sabreStep(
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
    firstSeconds: 0.14,
    between: 0.03,
    followSeconds: 0.15,
    hold: 0.11,
    propCue: "firstSettle",
    trunk: {
      type: "trunkLean",
      props: {
        start: "firstLift",
        end: "followSettle",
        rise: { start: "firstLift", end: "firstSettle" },
        fall: { start: "followLift", end: "followSettle" },
        toward: { type: "heading", azimuth: 0 },
        angle: 4,
        share: "spine",
      },
    },
  };
}

/** One-step advance footwork attached to an advancing blade cut or riposte. */
function advanceFootwork(): IAutoMovieMotionHumanOperand {
  const stepGoal = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget => ({
    type: "proportional",
    of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    axes: "stance",
    z: { metres: 0.2 },
  });
  return {
    type: "footwork",
    props: {
      start: "start",
      end: "end",
      lift: 0.05,
      steps: [
        {
          side: "left",
          leave: "strokeStart",
          time: "stroke",
          point: "sole",
          target: stepGoal("left"),
        },
        {
          side: "right",
          leave: "stroke",
          time: "end",
          point: "sole",
          target: stepGoal("right"),
        },
      ],
    },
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

/** Sabre high-outside line parry closing the guard line. */
function lineParry(blade: string): SceneBuildTypes.ActionParams<"parry"> {
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: "rightUpperArm",
  };
  return {
    blade,
    side: "right",
    axis: { from: "grip", to: "point", edge: "edge" },
    along: 1 / 6,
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
    approach: 0.3,
    hold: 0.3,
  };
}

/** Partner sabre parry meeting the incoming blade's foible (5/6) on own forte (1/6). */
function partnerParry(
  blade: string,
  performer: string,
  action: string,
  hold: number = 0.25,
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

/**
 * The long combat bouts: two performers trading strikes, defences and
 * footwork in one exchange after another.
 *
 * Each performer waits for the other by events. A defence answers the strike
 * it meets by the strike's anchor. A counter follows its performer's own
 * recovery or arrives with the other's reaction (a guard set, a flinch, a step
 * away, a fall), and a guard held against counters lasts until they are over.
 * The wrestlers' exchange is the grappling mutual's, whose two roles share one
 * clock.
 */
export const SCENES_BOUTS: readonly IScene[] = [
  staged(
    {
      id: "kickboxing-round",
      title: "Kickboxing round",
      summary:
        "Two kickboxers trade combinations and counters until a head kick knocks one down.",
      setting: "combat",
      roles: { red: "kickboxer", blu: "kickboxer" },
      needs: [],
      view: "side",
    },
    "kickboxing-round",
    { red: "m1", blu: "m2" },
    ({ red, blu }) => ({ performers: [
      // Both elite, opening a shuffle apart: Ren presses behind a feint and
      // a Dutch combination that ends in a low kick; Kai sways from the feint,
      // parries the jab, covers the cross, checks the low kick and counters;
      // Ren answers, then feints, digs the liver and ends it with a head kick.
      person(
        "red",
        red.body,
        0,
        0,
        0,
        [
          act("fightingGuard", { ...ORTHODOX, facing: site("blu", "face"), hold: 0.1 }),
          act("fightingStep", { ...ORTHODOX, direction: "right", steps: 2, length: RING_STEP }),
          act(
            "flinch",
            { ...SCENE_GESTURES.cover, target: at("blu", "handBackLeft"), intensity: 0.3 },
            { anchor: "kr-lean" },
          ),
          act("fightingStep", { ...ORTHODOX, direction: "forward", steps: 3, length: RING_STEP }),
          act("jab", { ...ORTHODOX, ...hit("blu", "face", { type: "feint", share: 0.4 }) }, { anchor: "kr-feint" }),
          act("jab", { ...ORTHODOX, ...hit("blu", "face") }, { anchor: "kr-jab" }),
          act("cross", { ...ORTHODOX, ...hit("blu", "chin") }, { anchor: "kr-cross" }),
          act("leadHook", { ...ORTHODOX, ...hit("blu", "jawRight") }, { anchor: "kr-hook" }),
          act("roundKick", { ...ORTHODOX, ...hit("blu", "thighOuterLeft") }, { anchor: "kr-low" }),
          // Kai's cross lands as this guard sets. Ren then braces until Kai's
          // kick has come back to the floor, and counters.
          act(
            "fightingGuard",
            { ...ORTHODOX, hold: 0.1 },
            { anchor: "kr-shell" },
          ),
          act(
            "fightingGuard",
            { ...ORTHODOX, hold: COVER_BOUND },
            { until: { type: "anchor-event", of: "kr-switch", event: "end" } },
          ),
          act("rearHook", { ...ORTHODOX, ...hit("blu", "jawLeft") }, { anchor: "kr-counter" }),
          act("fightingGuard", { ...ORTHODOX, hold: 0.2 }),
          act(
            "flinch",
            { ...SCENE_GESTURES.cover, target: at("blu", "soleRight"), intensity: 0.9 },
            { anchor: "kr-teeped" },
          ),
          // Give Kai time to recover the teep before the next high block.
          act("fightingGuard", { ...ORTHODOX, hold: 0.2 }),
          // Ren closes the remaining distance after Kai's recoil. The
          // shin meets the temple before the ankle reaches full extension.
          act("fightingStep", { ...ORTHODOX, direction: "forward", steps: 2, length: RING_STEP }),
          act("jab", { ...ORTHODOX, ...hit("blu", "face", { type: "feint", share: 0.5 }) }, { anchor: "kr-feint2" }),
          act("leadHook", { ...ORTHODOX, ...hit("blu", "liver") }, { anchor: "kr-body" }),
          act("roundKick", { ...ORTHODOX, ...hit("blu", "templeLeft") }, { anchor: "kr-ko" }),
          act("cheer", SCENE_GESTURES.cheer),
        ],
        "elite",
      ),
      person(
        "blu",
        blu.body,
        0,
        // In range of a jab: both arms cover the distance with their elbows
        // still bent, so Kai can recover the moving miss into his guard.
        0.8 * (arm(red.measure) + arm(blu.measure)),
        180,
        [
          act("fightingGuard", { ...ORTHODOX, facing: site("red", "face"), hold: 0.1 }),
          act("fightingStep", { ...ORTHODOX, direction: "left", steps: 2, length: RING_STEP }),
          act("jab", { ...ORTHODOX, ...hit("red", "face", MISS) }, { sync: { of: "kr-lean", event: "stroke", align: "impact" } }),
          answer("sway", "red", "kr-feint", "face"),
          answer("parry", "red", "kr-jab", "face"),
          answer("cover", "red", "kr-cross", "chin"),
          answer("check", "red", "kr-low", "thighOuterLeft"),
          act("cross", { ...ORTHODOX, ...hit("red", "chin") }, { sync: { of: "kr-shell", event: "set", align: "impact" } }),
          act("switchKick", { ...ORTHODOX, ...hit("red", "thighOuterRight") }, { anchor: "kr-switch" }),
          answer("roll", "red", "kr-counter", "jawLeft"),
          act("teep", { ...ORTHODOX, ...hit("red", "abdomen") }, { sync: { of: "kr-teeped", event: "start", align: "impact" } }),
          answer("highBlock", "red", "kr-feint2", "face"),
          act(
            "flinch",
            { ...SCENE_GESTURES.cover, target: at("red", "handBackLeft"), intensity: 0.8 },
            { sync: { of: "kr-body", event: "impact" } },
          ),
          act(
            "knockdown",
            { seated: 0.45, roll: 0.65, hold: 2 },
            { sync: { of: "kr-ko", event: "impact" } },
          ),
        ],
        "elite",
      ),
    ] }),
  ),
  scene(
    {
      id: "boxing-counters",
      title: "Boxing counters",
      summary:
        "Two boxers trade combinations; most are slipped, blocked or rolled, and one cross lands.",
      setting: "combat",
      roles: { ana: "boxer", bea: "boxer" },
      needs: [],
      view: "side",
    },
    "boxing-counters",
    [
      person("ana", "f1", 0, 0, 0, [
        act("fightingGuard", { ...BOXING, facing: site("bea", "face"), hold: 0.4 }),
        act("fightingStep", { ...BOXING, direction: "forward" }),
        act("jab", { ...BOXING, ...hit("bea", "face") }, { anchor: "ba-jab1" }),
        act("jab", { ...BOXING, ...hit("bea", "face") }, { anchor: "ba-jab2" }),
        act("cross", { ...BOXING, ...hit("bea", "chin") }, { anchor: "ba-cross" }),
        act("leadHook", { ...BOXING, ...hit("bea", "liver") }, { anchor: "ba-body" }),
        act("leadHook", { ...BOXING, ...hit("bea", "jawRight") }, { anchor: "ba-hook" }),
        act(
          "fightingGuard",
          { ...BOXING, hold: 0.6 },
          { anchor: "ba-shell" },
        ),
        act(
          "flinch",
          { ...SCENE_GESTURES.cover, target: at("bea", "handBackRight"), intensity: 0.4 },
          { anchor: "ba-lean" },
        ),
        act("cross", { ...BOXING, ...hit("bea", "chin") }, { anchor: "ba-counter" }),
        act("fightingStep", { ...BOXING, direction: "left", length: 0.7 }),
        act("jab", { ...BOXING, ...hit("bea", "abdomen") }, { anchor: "ba-jab3" }),
        act("leadUppercut", { ...BOXING, ...hit("bea", "chin") }, { anchor: "ba-up" }),
        act("rearHook", { ...BOXING, ...hit("bea", "jawLeft") }, { anchor: "ba-rhook" }),
        act(
          "fightingGuard",
          // Bea's jab and cross land on this guard; her hook ends it.
          { ...BOXING, hold: COVER_BOUND },
          { until: { type: "anchor-event", of: "ba-hook2", event: "start" } },
        ),
        act(
          "flinch",
          { ...SCENE_GESTURES.cover, target: at("bea", "handBackLeft"), intensity: 0.4 },
          { sync: { of: "ba-hook2", event: "impact", align: "stroke" } },
        ),
        act("cross", { ...BOXING, ...hit("bea", "chin") }, { anchor: "ba-fin1" }),
        act("leadHook", { ...BOXING, ...hit("bea", "jawRight") }, { anchor: "ba-fin2" }),
        act("fightingStep", { ...BOXING, direction: "back" }),
        act("fightingGuard", { ...BOXING, hold: 0.9 }),
      ]),
      person("bea", "f2", 0, 1.25, 180, [
        act("fightingGuard", { ...BOXING, facing: site("ana", "face"), hold: 0.8 }),
        act("defend", against("parry", "ana", "ba-jab1", "face")),
        answer("slip", "ana", "ba-jab2", "face"),
        answer("sway", "ana", "ba-cross", "chin"),
        answer("elbowBlock", "ana", "ba-body", "liver"),
        answer("roll", "ana", "ba-hook", "jawRight"),
        act("jab", { ...BOXING, ...hit("ana", "face") }, { sync: { of: "ba-shell", event: "set", align: "impact" } }),
        act("rearHook", { ...BOXING, ...hit("ana", "jawLeft", MISS) }, { sync: { of: "ba-lean", event: "stroke", align: "impact" } }),
        act(
          "flinch",
          { ...SCENE_GESTURES.cover, target: at("ana", "handBackRight"), intensity: 0.6 },
          { sync: { of: "ba-counter", event: "impact" } },
        ),
        act("defend", against("elbowBlock", "ana", "ba-jab3", "abdomen")),
        answer("cover", "ana", "ba-up", "chin"),
        answer("roll", "ana", "ba-rhook", "jawLeft"),
        act("fightingStep", { ...BOXING, direction: "right", length: 0.7 }),
        act("jab", { ...BOXING, ...hit("ana", "face") }),
        act("cross", { ...BOXING, ...hit("ana", "sternum") }),
        act("leadHook", { ...BOXING, ...hit("ana", "jawRight", MISS) }, { anchor: "ba-hook2" }),
        answer("cover", "ana", "ba-fin1", "chin"),
        answer("cover", "ana", "ba-fin2", "jawRight"),
        act("fightingStep", { ...BOXING, direction: "back" }),
        act("fightingGuard", { ...BOXING, hold: 0.9 }),
      ]),
    ],
  ),
  scene(
    {
      id: "wrestling-scramble",
      title: "Wrestling scramble",
      summary:
        "Two screen wrestlers circle and rehearse two signals, ending with a separately timed floor reaction.",
      setting: "combat",
      roles: { red: "wrestler", blue: "wrestler" },
      needs: [],
      skill: "novice",
    },
    "wrestling-scramble",
    [
      person("red", "m1", 0, -0.21, 0, [
        act("stand", { hold: 0.4, sway: 0 }),
        act("fightingStep", { ...ORTHODOX, direction: "left", length: 1.25 }),
        act("fightingStep", { ...ORTHODOX, direction: "right", length: 1.25 }),
        act("crouch", {
          depth: { type: "knee", degrees: 100 },
          pitch: 34.7,
          descend: 1.0,
          hold: 0.8,
          ascend: 1.0,
        }),
        act("fightingStep", { ...ORTHODOX, direction: "forward", length: 1 }),
        act("fightingStep", { ...ORTHODOX, direction: "back", length: 1 }),
        act("fightingStep", { ...ORTHODOX, direction: "right", length: 1.25 }),
        act("fightingStep", { ...ORTHODOX, direction: "left", length: 1.25 }),
        act("fightingStep", { ...ORTHODOX, direction: "forward", length: 1 }),
        act("fightingStep", { ...ORTHODOX, direction: "back", length: 1 }),
        act("fightingStep", { ...ORTHODOX, direction: "left", length: 1.25 }),
        act("fightingStep", { ...ORTHODOX, direction: "right", length: 1.25 }),
        act("stand", { hold: 0.3, sway: 0 }),
      ]),
      person("blue", "m2", -0.46, 0.9, 165, [
        act("stand", { hold: 0.4, sway: 0 }),
        act("fightingStep", { ...ORTHODOX, direction: "right", length: 1.25 }),
        act("fightingStep", { ...ORTHODOX, direction: "left", length: 1.25 }),
        act("crouch", {
          depth: { type: "knee", degrees: 100 },
          pitch: 34.7,
          descend: 1.0,
          hold: 0.8,
          ascend: 1.0,
        }),
        act("fightingStep", { ...ORTHODOX, direction: "back", length: 1 }),
        act("fightingStep", { ...ORTHODOX, direction: "forward", length: 1 }),
        act("fightingStep", { ...ORTHODOX, direction: "left", length: 1.25 }),
        act("fightingStep", { ...ORTHODOX, direction: "right", length: 1.25 }),
        act("fightingStep", { ...ORTHODOX, direction: "back", length: 1 }),
        act("fightingStep", { ...ORTHODOX, direction: "forward", length: 1 }),
        act("fightingStep", { ...ORTHODOX, direction: "right", length: 1.25 }),
        act("fightingStep", { ...ORTHODOX, direction: "left", length: 1.25 }),
        act("stand", { hold: 0.3, sway: 0 }),
      ]),
    ],
    [],
    [
      mutual({
        name: "grappling",
        cast: { initiator: "red", receiver: "blue" },
        params: {
          approach: 0.4,
          hold: 0.6,
          withdraw: 0.4,
          blocking: {
            initiator: { blocking: { type: "dip", depth: 0.2, pitch: 12 } },
            responder: { blocking: { type: "denied" } },
          },
        },
      }),
      mutual({
        name: "grappling",
        cast: { initiator: "red", receiver: "blue" },
        params: {
          approach: 0.4,
          hold: 0.8,
          withdraw: 0.4,
          blocking: {
            initiator: {
              blocking: { type: "dip", depth: 0.25, pitch: 18 },
              contact: {
                side: "right",
                target: site("blue", "thighOuterLeft"),
              },
            },
            responder: { blocking: { type: "turn", degrees: -20 } },
          },
        },
      }),
    ],
  ),
  staged(
    {
      id: "sabre-bout",
      title: "Sabre bout",
      summary:
        "Two fencers draw sabres; one lands a counter-riposte, then void-steps away from a riposte.",
      setting: "combat",
      roles: { red: "fencer", blu: "fencer" },
      needs: [],
      view: "side",
    },
    "sabre-bout",
    { red: "m1", blu: "m2" },
    ({ red, blu }) => ({ performers: [
      person("red", red.body, 0, 0, 0, [
        act("pickUp", {
          prop: "sabreR",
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
        act("enGarde", enGardeParams("sabreR", 0.8)),
        act("stageBladeFootwork", sabreStep("forward", STEP)),
        act(
          "strikeCut",
          {
            blade: "sabreR",
            side: "right",
            target: parriedTarget("blu", "crown"),
            outcome: { type: "extend" },
            speed: 8,
            swing: 110,
            windup: { target: guardGoal("high") },
            windupSeconds: 0.2,
            delivery: 0.24,
            follow: 0,
            followSeconds: 0,
            recovery: 0.35,
            footwork: advanceFootwork(),
          },
          { anchor: "sb-head" },
        ),
        act(
          "strikeCut",
          {
            blade: "sabreR",
            side: "right",
            target: parriedTarget("blu", "ribsLeft"),
            outcome: { type: "extend" },
            speed: 8,
            swing: 110,
            windup: { target: guardGoal("high") },
            windupSeconds: 0.2,
            delivery: 0.24,
            follow: 0,
            followSeconds: 0,
            recovery: 0.35,
            footwork: advanceFootwork(),
          },
          { anchor: "sb-flank" },
        ),
        act("enGarde", enGardeParams("sabreR", 0.6)),
        act("parry", lineParry("sabreR"), { anchor: "sb-close" }),
        act(
          "riposte",
          {
            blade: "sabreR",
            side: "right",
            target: site("blu", "chestRight"),
            outcome: { type: "land" },
            speed: 3,
            through: { x: 0, y: 0, z: -1 },
            delivery: 0.35,
            follow: 0.04,
            followSeconds: 0.05,
            recovery: 0.45,
          },
          { anchor: "sb-touch" },
        ),
        act("stageBladeFootwork", sabreStep("back", STEP)),
        act("fencingGuard", fencingGuardParams("sabreR", "ox", 1)),
        act("stageBladeFootwork", sabreStep("forward", STEP)),
        act("strikeCut", {
          blade: "sabreR",
          side: "right",
          target: site("blu", "shoulderLeft"),
          outcome: { type: "feint", share: 0.5 },
          speed: 8,
          swing: 110,
          windup: { target: guardGoal("high") },
          windupSeconds: 0.2,
          delivery: 0.24,
          follow: 0,
          followSeconds: 0,
          recovery: 0.35,
        }),
        act(
          "lunge",
          {
            blade: "sabreR",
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
          { anchor: "sb-lunge" },
        ),
        act("enGarde", enGardeParams("sabreR", 2.4)),
        act(
          "stageBladeFootwork",
          sabreStep("back", 0.3),
          { anchor: "sb-hit" },
        ),
        act("fencingGuard", fencingGuardParams("sabreR", "low", 1.6)),
      ]),
      // A blade's length and more than half of each arm apart, so a lunge
      // reaches the other and a parry meets it on the way.
      person("blu", blu.body, 0, SABRE.bladeLength + 0.6 * (arm(red.measure) + arm(blu.measure)), 180, [
        act("pickUp", {
          prop: "sabreB",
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
        act("enGarde", enGardeParams("sabreB", 0.8)),
        act(
          "parry",
          partnerParry("sabreB", "red", "sb-head"),
          { sync: { of: "sb-head", align: "stroke" } },
        ),
        act(
          "parry",
          partnerParry("sabreB", "red", "sb-flank"),
          { sync: { of: "sb-flank", align: "stroke" } },
        ),
        act(
          "riposte",
          {
            blade: "sabreB",
            side: "right",
            target: parriedTarget("red", "chestRight"),
            outcome: { type: "extend" },
            speed: 3,
            through: { x: 0, y: 0, z: -1 },
            delivery: 0.35,
            follow: 0,
            followSeconds: 0,
            recovery: 0.45,
          },
          { sync: { of: "sb-close", event: "stroke", align: "stroke" } },
        ),
        act(
          "flinch",
          { ...SCENE_GESTURES.cover, target: at("red", "palmRight"), intensity: 0.5 },
          { sync: { of: "sb-touch" } },
        ),
        act("fencingGuard", fencingGuardParams("sabreB", "high", 1)),
        act("fencingGuard", fencingGuardParams("sabreB", "middle", 1.2)),
        act(
          "parry",
          partnerParry("sabreB", "red", "sb-lunge", 0),
          { sync: { of: "sb-lunge", align: "stroke" } },
        ),
        act(
          "riposte",
          {
            blade: "sabreB",
            side: "right",
            target: site("red", "chestLeft"),
            outcome: { type: "land" },
            speed: 3,
            through: { x: 0, y: 0, z: -1 },
            delivery: 0.35,
            follow: 0.04,
            followSeconds: 0.05,
            recovery: 0.45,
            footwork: advanceFootwork(),
          },
          { sync: { of: "sb-hit", event: "start", align: "stroke" } },
        ),
        act("stageBladeFootwork", sabreStep("back", STEP)),
        act("enGarde", enGardeParams("sabreB", 1.4)),
      ]),
    ], objects: [
      {
        ...sheathed("sabreR", "sabre", "red", "left"),
        params: SABRE,
      },
      {
        ...sheathed("sabreB", "sabre", "blu", "left"),
        params: SABRE,
      },
    ] }),
  ),
  scene(
    {
      id: "stage-brawl",
      title: "Stage brawl",
      summary:
        "Two brawlers trade a grab, slaps, a shove and a push kick until a hook drops one.",
      setting: "combat",
      roles: { rex: "brawler", ned: "brawler" },
      needs: [],
      view: "side",
    },
    "stage-brawl",
    [
      // Rex leads and sells: Ned's strikes are synced onto Rex's reactions.
      person("rex", "m2", 0, 0, 0, [
        act(
          "touch",
          {
            approach: 0.35,
            hold: 0.4,
            withdraw: 0.35,
            hands: [
              {
                side: "right",
                surface: "palm",
                target: site("ned", "upperArmRight"),
              },
            ],
          },
          { anchor: "br-grab" },
        ),
        act(
          "touch",
          {
            approach: 0.3,
            hold: 0.12,
            withdraw: 0.35,
            hands: [
              {
                side: "right",
                surface: "palm",
                shape: "flat",
                target: site("ned", "cheekLeft"),
                miss: {
                  position: { x: 0, y: 0.09, z: 0 },
                  rotation: IDENTITY_ROTATION,
                },
              },
            ],
          },
          { anchor: "br-slap" },
        ),
        act("stand", { hold: 0.7 }),
        act(
          "give",
          {
            target: at("ned", "handBackRight"),
            part: "trunk",
            way: "away",
            ...SCENE_GESTURES.trunkGives,
          },
          { anchor: "br-sold" },
        ),
        act(
          "touch",
          {
            approach: 0.3,
            hold: 0.25,
            withdraw: 0.35,
            hands: [
              {
                side: "right",
                surface: "palm",
                shape: "flat",
                target: site("ned", "chestLeft"),
              },
              {
                side: "left",
                surface: "palm",
                shape: "flat",
                target: site("ned", "chestRight"),
              },
            ],
          },
          { anchor: "br-shove" },
        ),
        act("stand", { hold: 0.1 }),
        act("rearHook", { ...ORTHODOX, ...hit("ned", "jawLeft", MISS) }, { anchor: "br-swing" }),
        act("fightingStep", { ...ORTHODOX, direction: "back", length: 1.5 }),
        act("fightingGuard", { ...ORTHODOX, facing: site("ned", "face"), hold: 0.4 }),
        act(
          "flinch",
          { ...SCENE_GESTURES.cover, target: at("ned", "soleRight"), intensity: 0.9 },
          { anchor: "br-pushed" },
        ),
        act("fightingStep", { ...ORTHODOX, direction: "back", length: 1.5 }),
        act("fightingStep", { ...ORTHODOX, direction: "forward", length: 1.5 }),
        act(
          "knockdown",
          { seated: 0.45, roll: 0.65, hold: 1 },
          { anchor: "br-drop" },
        ),
      ]),
      person("ned", "m1", 0, 0.6, 180, [
        act(
          "give",
          {
            target: at("rex", "palmRight"),
            part: "trunk",
            way: "toward",
            ...SCENE_GESTURES.trunkGives,
          },
          { sync: { of: "br-grab" } },
        ),
        act("flinch", { ...SCENE_GESTURES.cover, target: at("rex", "palmRight") }),
        act(
          "give",
          {
            target: at("rex", "palmRight"),
            part: "head",
            way: "away",
            ...SCENE_GESTURES.headGives,
          },
          { sync: { of: "br-slap", event: "ready" } },
        ),
        act(
          "touch",
          {
            approach: 0.3,
            hold: 0.12,
            withdraw: 0.35,
            hands: [
              {
                side: "right",
                surface: "handBack",
                shape: "relaxed",
                target: site("rex", "cheekRight"),
                miss: {
                  position: { x: 0, y: 0.09, z: 0 },
                  rotation: IDENTITY_ROTATION,
                },
              },
            ],
          },
          { sync: { of: "br-sold", event: "start", align: "ready" } },
        ),
        act(
          "give",
          {
            target: at("rex", "palmRight"),
            part: "trunk",
            way: "away",
            ...SCENE_GESTURES.trunkGives,
          },
          { sync: { of: "br-shove", event: "ready" } },
        ),
        act(
          "crouch",
          {
            depth: { type: "knee", degrees: 100 },
            pitch: 34.7,
            descend: 0.4,
            hold: DUCK_SECONDS,
            ascend: 0.4,
          },
          { sync: { of: "br-swing", align: "lowest", offset: -DUCK_SECONDS / 2 } },
        ),
        act("teep", { ...ORTHODOX, ...hit("rex", "abdomen") }, { sync: { of: "br-pushed", event: "start", align: "impact" } }),
        act("rearHook", { ...ORTHODOX, ...hit("rex", "jawLeft") }, { sync: { of: "br-drop", event: "start", align: "impact" } }),
        act("fightingStep", { ...ORTHODOX, direction: "back", length: 1.5 }),
        act("fightingGuard", { ...ORTHODOX, facing: site("rex", "face"), hold: 0.4 }),
      ]),
    ],
  ),
];
