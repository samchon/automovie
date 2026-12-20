import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import type { IScene } from "../structures/IScene";
import { CATCHER_GLOVE } from "./CATCHER_GLOVE";
import { FIST_PUMP } from "./FIST_PUMP";
import { INSTEP_KICK } from "./INSTEP_KICK";
import { READY_BOUNCE } from "./READY_BOUNCE";
import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";
import { TAKE_OFF } from "./TAKE_OFF";
import { battingAddress, golfAddress, racketReady, racketSplit } from "./sportAddress";
import {
  BASEBALL_HIT,
  BASEBALL_PITCH,
  DRIVE_BALL,
  GOLF_DRIVE,
  GOLF_PUTT,
  GREEN_TOP,
  GROUND_CATCH,
  GROUND_CATCH_TIME,
  PITCH_AIR_TIME,
  PUTT_BALL,
} from "./sportImpact";
import { floorTumble } from "./tumblingCourse";

const { act, at, object, person, scene, to }: typeof SceneBuild = SceneBuild;

/** Seat the real glove's wrist opening on the left hand, with its pocket on the palm side. */
function fielderGlove(): ReturnType<typeof object> {
  const gloveParams = { mass: 0.6, thickness: 0.07 } as const;
  const glove = ArchetypeRegistry.build("createGlove", { kind: "fielder", ...gloveParams }, 21);
  const opening = glove.affordance("hand").frame.translation;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  // The canonical left hand has its fingers along +X and its palm toward -Y.
  const { rotation } = AutoMovieGeometryTransform.facing(zero, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 });
  return {
    ...object("fielder-glove", "createGlove", "fielder", 0, 0, 0, 0, gloveParams),
    worn: {
      subject: "fie",
      bone: "leftHand",
      offset: {
        position: AutoMovieGeometryVector3.scale(AutoMovieGeometryQuaternion.rotateVector(rotation, opening), -1),
        rotation,
      },
    },
  };
}

/**
 * Metres per second each ball-yard kick launches its ball, level: the scene's
 * choice, below the 18 to 35 m/s of a maximal instep kick (Kellis and Katis
 * 2007, J Sports Sci Med 6:154), as kicks about a yard rather than shots.
 */
const YARD_KICK_SPEED: number = 12;
// Each receiver meets the same timed flight that the sender prepares.
const YARD_THROW_SECONDS: number = 0.5;
const YARD_PASS_SECONDS: number = 0.6;

/**
 * Where the relay's outgoing runner holds the open right palm for the
 * upsweep, from the pelvis along the runner's root frame (`+X` left, `+Y` up,
 * `+Z` ahead, metres): beside and behind the right hip. No study places it;
 * it is the point the relay template's own test plays.
 */
const RELAY_PALM_RIGHT: IAutoMovieVector3 = { x: -0.2, y: 0.1, z: -0.3 };

/** The opposite lane receives with the same offset beside its left hip. */
const RELAY_PALM_LEFT: IAutoMovieVector3 = {
  ...RELAY_PALM_RIGHT,
  x: -RELAY_PALM_RIGHT.x,
};

/**
 * A two-foot leap to a floor spot, then the landing.
 *
 * The crouch, push and landing take `TAKE_OFF`'s timing, and the 0.3 m apex
 * is these scenes' choice.
 *
 * @param x The landing spot, world metres.
 * @param z The landing spot, world metres.
 * @param yaw The leaper's heading, degrees about +Y.
 * @param more The jump's timing, such as its sync to a partner's stroke.
 * @returns The jump and the landing.
 */
function leap(
  x: number,
  z: number,
  yaw: number,
  more: SceneBuildTypes.IActionOptions = {},
): ReturnType<typeof SceneBuild.act>[] {
  return [
    act(
      "aerialJump",
      { apex: 0.3, push: TAKE_OFF.push, to: spot(x, z, yaw) },
      more,
    ),
    act("land", { recover: TAKE_OFF.recover }),
  ];
}

/**
 * A standing tucked salto to a floor spot, forward or back, then the landing.
 *
 * The 0.7 m apex, half-second push and 90-degree crouch match the tucked
 * somersault and its travelling variant in the aerial jump tests.
 *
 * @param way The salto's row: head forward or back.
 * @param x The landing spot, world metres.
 * @param z The landing spot, world metres.
 * @param yaw The gymnast's heading, degrees about +Y.
 * @returns The salto and the landing.
 */
function salto(
  way: "frontSalto" | "backSalto",
  x: number,
  z: number,
  yaw: number,
): ReturnType<typeof SceneBuild.act>[] {
  return [
    act(way, {
      apex: 0.7,
      push: 0.5,
      depth: 90,
      shape: "tuck",
      to: spot(x, z, yaw),
    }),
    act("land", { recover: TAKE_OFF.recover }),
  ];
}

/**
 * A floor spot a jump comes down on, facing a heading, as a world frame.
 *
 * @param x World metres.
 * @param z World metres.
 * @param yaw The heading, degrees about +Y.
 * @returns The frame target.
 */
function spot(
  x: number,
  z: number,
  yaw: number,
): IAutoMovieMotionFrameTarget {
  const half: number = (yaw * Math.PI) / 360;
  return {
    type: "world",
    transform: {
      position: { x, y: 0, z },
      rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
    },
  };
}

/** The planted circle mark and accelerating heel-ball turns for each throw. */
function hammerTurn(count: number, release: boolean): IAutoMovieMotionHumanHammerTurn {
  const posture = (yaw: number, pitch: number): IAutoMovieMotionHumanExerciseKey.IKey => ({
    yaw, pitch, roll: 0, lift: 0,
    joints: {
      leftUpperArm: [47, 30, 0], rightUpperArm: [50, -35, -45],
      leftLowerArm: [28, 0, 0], rightLowerArm: [60, 0, 0],
      leftUpperLeg: [13, 0, 0], rightUpperLeg: [16, 0, 0],
      leftLowerLeg: [23, 0, 0], rightLowerLeg: [26, 0, 0],
      leftFoot: [10, 0, 0], rightFoot: [10, 0, 0],
    },
  });
  // Rigid left-foot heel-ball cyclotron across the circle: at `ball_i` the
  // foot faces `-156 deg`, placing the ball `L` ahead of the heel along that
  // heading; pivoting on the ball back to `0 deg` places the next heel `L`
  // behind that ball, and the right foot plants at its standing offset.
  const footLen: number = 0.2236;
  const ballYawRad: number = (-156 * Math.PI) / 180;
  const ballDx: number = footLen * Math.sin(ballYawRad);
  const ballDz: number = footLen * Math.cos(ballYawRad);
  const stepDx: number = ballDx;
  const stepDz: number = ballDz - footLen;
  const startHeelX: number = 0.0905;
  const startHeelZ: number = -0.0675;
  return {
    pivot: "left",
    windup: { seconds: 0.62, posture: posture(0, 14) },
    turns: Array.from({ length: count }, (_, index) => {
      const yaw: number = -360 * index;
      const pace: number = release ? 1 - index * 0.12 : 1;
      const hx: number = startHeelX + index * stepDx;
      const hz: number = startHeelZ + index * stepDz;
      const bx: number = hx + ballDx;
      const bz: number = hz + ballDz;
      const nextHx: number = hx + stepDx;
      const nextHz: number = hz + stepDz;
      return {
        heel: { seconds: 0.38 * pace, posture: posture(yaw - 156, 16), target: spot(hx, hz, yaw - 65) },
        ball: { seconds: 0.38 * pace, posture: posture(yaw - 316, 13), target: spot(bx, bz, yaw - 242) },
        plant: { seconds: 0.16 * pace, posture: posture(yaw - 360, 11), target: spot(nextHx - 0.181, nextHz + 0.149, yaw - 360) },
      };
    }),
    release,
    recovery: { seconds: 0.68, posture: posture(-360 * count - (release ? 36 : 0), 6) },
    ...(release ? {
      implement: {
        prop: "hammer", hand: "right", support: "handle",
        freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
      },
    } : {}),
  };
}

/** The sport scenes of #3392: games, athletics, gymnastics and forms. */
export const SCENES_GAMES: readonly IScene[] = [
  scene(
    {
      id: "tennis-rally",
      title: "Tennis feed",
      summary:
        "A feeder hand-feeds a ball over the net and the receiver drives it back with a forehand.",
      setting: "sport",
      roles: { ana: "receiver", bea: "feeder" },
      needs: [],
      view: "three-quarter",
      distance: 13.7,
    },
    "tennis",
    [
      person("bea", "f2", 0, 6, 180, [
        act("pickUp", {
          prop: "tennis-ball",
          hand: "left",
          handle: "grip",
          lift: 0.14,
        }),
        act("pickUp", {
          prop: "bea-racket",
          handle: "grip",
          lift: 0.1,
          use: { tip: "sweetSpot", line: "oblique" },
        }),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          {
            kind: "handballThrow",
            hand: "left",
            prop: "tennis-ball",
            at: { x: -0.81, y: 1.28, z: 0.55 },
            flightDuration: 0.85,
          },
          { anchor: "tennis-feed" },
        ),
        act("racket", racketReady(0.4, "bea-racket")),
        act("step", { direction: "left", steps: 1, length: 0.14 }),
        act("step", { direction: "right", steps: 1, length: 0.14 }),
        act("racket", racketReady(0.4, "bea-racket")),
        act("step", { direction: "right", steps: 1, length: 0.14 }),
        act("step", { direction: "left", steps: 1, length: 0.14 }),
        act("racket", racketReady(0.4, "bea-racket")),
      ]),
      person("ana", "f1", 0, 0, 0, [
        act("pickUp", {
          prop: "ana-racket",
          handle: "grip",
          lift: 0.11,
          use: { tip: "sweetSpot", line: "oblique" },
        }),
        act("racket", racketReady(0.25, "ana-racket")),
        act("step", { direction: "right", steps: 1, length: 0.14 }),
        act("step", { direction: "left", steps: 1, length: 0.14 }),
        act("splitStep", { split: racketSplit(), implement: "ana-racket" }),
        act(
          "forehand",
          {
            tool: "ana-racket",
            ball: "tennis-ball",
            target: {
              kind: "point",
              frame: "world",
              at: { x: 0.8, y: 0, z: 5.6 },
            },
            impact: 0.55,
            recovery: 0.4,
            speed: 8.9,
          },
          {
            anchor: "tennis-return",
            sync: { of: "tennis-feed", event: "stroke", offset: 0.85 - 0.55 },
          },
        ),
        act("step", { direction: "right", steps: 1, length: 0.14 }),
        act("step", { direction: "left", steps: 1, length: 0.14 }),
        act("racket", racketReady(0.4, "ana-racket")),
        act("splitStep", { split: racketSplit(), implement: "ana-racket" }),
        act("step", { direction: "left", steps: 1, length: 0.14 }),
        act("step", { direction: "right", steps: 1, length: 0.14 }),
      ]),
    ],
    [
      // A bench beside each player, its seat 0.44 m up, holds the racket
      // lying along it, its grip toward the player; the feeder's also holds the
      // ball beside the grip.
      {
        ...object("ana-bench", "createBench", "flat", -0.36, 0.75, 0, 0, {
          height: 0.44,
        }),
        fixed: true,
      },
      {
        ...object("bea-bench", "createBench", "flat", 0.35, 5.2, 0, 0, {
          height: 0.44,
        }),
        fixed: true,
      },
      {
        ...object(
          "ana-racket",
          "createRacket",
          "tennis",
          -0.36,
          0.19,
          0,
          0.452,
        ),
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
      {
        ...object("bea-racket", "createRacket", "tennis", 0.35, 5.76, 0, 0.452),
        rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
      object(
        "tennis-ball",
        "createSphericalBall",
        "tennis",
        0.25,
        5.76,
        0,
        0.474,
      ),
      {
        ...object("court-net", "createTennisNet", undefined, 0, 3),
        fixed: true,
      },
    ],
  ),
  scene(
    {
      id: "at-bat",
      title: "At bat",
      summary:
        "A pitcher winds up and throws overarm to the plate; the batter, set in his stance, swings and drives it into the field, where the shortstop charges the ground ball; the catcher holds her crouch behind the plate.",
      setting: "sport",
      roles: { pit: "pitcher", batter: "batter", cat: "catcher", fie: "fielder" },
      needs: [],
      view: "side",
    },
    "baseball",
    [
      person("pit", "m2", 0, 6, 180, [
        act("pickUp", { prop: "baseball", hand: "right", handle: "grip", lift: 0.1 }),
        act("stand", { hold: 2.8 }),
        act("pass", BASEBALL_PITCH, { anchor: "pit" }),
      ]),
      // A right-handed batter faces the plate from its first-base side, the
      // bat taken up from beside his back foot.
      person("batter", "m1", 1.08, 0.7, 270, [
        act("pickUp", {
          prop: "bat",
          hand: "right",
          handle: "primaryGrip",
          lift: 0.05,
          use: { tip: "strike", line: "square" },
        }),
        act("baseball", battingAddress("bat")),
        act(
          "baseballHit",
          BASEBALL_HIT,
          {
            anchor: "hit",
            sync: { of: "pit", event: "release", align: "impact", offset: PITCH_AIR_TIME },
          },
        ),
      ]),
      person("cat", "f2", 0, 0, 0, [
        act("catcherCrouch", { hold: 4, glove: CATCHER_GLOVE }),
      ]),
      // Face back along the drive. Leave the glove ahead of the crouch
      // and to the fielder's left on the first hop.
      person("fie", "f1", GROUND_CATCH.x + 0.06, GROUND_CATCH.z + 0.42, 164, [
        act("stand", { hold: 1 }),
        act(
          "fieldGrounder",
          {
            set: 0.5, hold: 1.8, relax: 0.5, side: "left", knee: 90, pitch: 35,
            grounder: { ball: "baseball", partner: { performer: "batter", action: "hit" }, glove: "fielder-glove" },
          },
          {
            sync: { of: "hit", event: "impact", align: "ready", offset: GROUND_CATCH_TIME },

          },
        ),
      ]),
    ],
    [
      // The staged turf gives the batted ball a low hop for the fielder.
      object("baseball", "createSphericalBall", "baseball", 0.22, 5.8, 0, 0, { restitution: 0.34 }),
      object("bat", "createBaseballBat", undefined, 0.78, 0.45),
      fielderGlove(),
    ],
  ),
  scene(
    {
      id: "volleyball",
      title: "Volleyball rehearsal",
      summary:
        "Four players rehearse digs, overhead sets, arm swings and timed jumps.",
      setting: "sport",
      roles: { v1: "libero", v2: "setter", v3: "hitter", v4: "blocker" },
      needs: [],
    },
    "volleyball",
    [
      // The libero waits with both hands apart and open between digs.
      person("v1", "f1", -1, -1, 0, [
        act("ballSport", { kind: "ready", hold: 0.8 }),
        act("volleyDig", {}, { anchor: "vb-dig1" }),
        // Give the setter the same reset beat between all three exchanges.
        act("ballSport", { kind: "ready", hold: 1.3 }),
        act("volleyDig", {}, { anchor: "vb-dig2" }),
        act("ballSport", { kind: "ready", hold: 1.3 }),
        act("volleyDig", {}, { anchor: "vb-dig3" }),
        act("ballSport", { kind: "ready", hold: 1.4 }),
        act("gesture", { kind: "fistPump", count: 2, pump: FIST_PUMP }),
      ]),
      person("v2", "f2", 0, 0, 0, [
        act("ballSport", { kind: "ready", hold: 0.8 }),
        act("stand", { hold: 1.5 }),
        act(
          "volleySet",
          {},
          {
            anchor: "vb-set1",
            sync: { of: "vb-dig1", event: "stroke", offset: 0.15 },
          },
        ),
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 1 }),
        act("stand", { hold: 1.5 }),
        act(
          "volleySet",
          {},
          {
            anchor: "vb-set2",
            sync: { of: "vb-dig2", event: "stroke", offset: 0.15 },
          },
        ),
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 1 }),
        act("stand", { hold: 1.5 }),
        act(
          "volleySet",
          {},
          {
            anchor: "vb-set3",
            sync: { of: "vb-dig3", event: "stroke", offset: 0.15 },
          },
        ),
        act("stand", { hold: 0.3 }),
        act("ballSport", { kind: "ready", hold: 0.7 }),
        act("gesture", { kind: "cheer" }),
      ]),
      person("v3", "m1", 1, 0.2, 0, [
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 5 }),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          { kind: "volleyballSpike" },
          {
            anchor: "vb-spike1",
            sync: { of: "vb-set1", event: "stroke", offset: 0.65 },
          },
        ),
        act("step", { direction: "back", steps: 1 }),
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 2 }),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          { kind: "volleyballSpike" },
          {
            anchor: "vb-spike2",
            sync: { of: "vb-set2", event: "stroke", offset: 0.65 },
          },
        ),
        act("step", { direction: "back", steps: 1 }),
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 2 }),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          { kind: "volleyballSpike" },
          {
            anchor: "vb-spike3",
            sync: { of: "vb-set3", event: "stroke", offset: 0.65 },
          },
        ),
        act("step", { direction: "back", steps: 1 }),
        act("gesture", { kind: "fistPump", count: 3, pump: FIST_PUMP }),
      ]),
      person("v4", "m2", 1.5, 2.6, 180, [
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 5 }),
        act("stand", { hold: 1.5, sway: 0 }),
        // The block's apex meets the spike: the feet leave the 0.25 s a 0.3 m
        // rise takes, sqrt(2 apex / g), before the spiker's stroke.
        ...leap(1.5, 2.4, 180, {
          sync: {
            of: "vb-spike1",
            event: "stroke",
            align: "takeoff",
            offset: -0.25,
          },
        }),
        act("step", { direction: "back", steps: 1 }),
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 1 }),
        act("stand", { hold: 1, sway: 0 }),
        ...leap(1.5, 2.4, 180, {
          sync: {
            of: "vb-spike2",
            event: "stroke",
            align: "takeoff",
            offset: -0.25,
          },
        }),
        act("step", { direction: "back", steps: 1 }),
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 1 }),
        act("stand", { hold: 1, sway: 0 }),
        ...leap(1.5, 2.4, 180, {
          sync: {
            of: "vb-spike3",
            event: "stroke",
            align: "takeoff",
            offset: -0.25,
          },
        }),
        act("rest", { left: "hip", right: "hip", hold: 1 }),
        act("dontKnow"),
      ]),
    ],
  ),
  scene(
    {
      id: "penalty",
      title: "Penalty",
      summary:
        "A kicker scores high past a keeper diving the wrong way; a defender slides in late.",
      setting: "sport",
      roles: { kic: "kicker", kee: "goalkeeper", def: "defender" },
      needs: [],
    },
    "penalty",
    [
      person("kic", "m1", 0, 0, 0, [
        act("walk", { to: to(0, -1), face: 0 }),
        act("rest", { left: "hip", right: "hip", hold: 1.8 }),
        act("look", { target: at("kee", "face"), duration: 1.2 }),
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 4 }),
        act("stand", { hold: 0.9 }),
        act("run", { to: to(0, 1), pace: "sprint" }),
        act(
          "kickRight",
          {
            ball: "ball",
            target: {
              kind: "point",
              frame: "world",
              at: { x: 1.7, y: 0.9, z: 11.4 },
            },
            speed: 22,
            lift: 4,
            ...INSTEP_KICK,
          },
          { anchor: "pen-kick" },
        ),
        act("gesture", { kind: "fistPump", count: 1, pump: FIST_PUMP }),
      ]),
      person("kee", "m2", 0, 11, 180, [
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 3 }),
        act("step", { direction: "left", steps: 1 }),
        act("step", { direction: "right", steps: 1 }),
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 3 }),
        act("step", { direction: "right", steps: 1 }),
        act("step", { direction: "left", steps: 1 }),
        act("crouch", { hold: 0.3 }),
        act("stand", { hold: 4.5, sway: 0 }),
        act(
          "goalkeeperDiveLeft",
          { feet: "both", push: 0.2, velocity: { x: -2.35, y: 1.2, z: -0.14 }, friction: 0.55, settle: 0.62 },
          { sync: { of: "pen-kick", event: "stroke", offset: 0.1 } },
        ),
      ]),
      person("def", "f1", 3, 3, 349, [
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 4 }),
        act("rest", { left: "hip", right: "hip", hold: 1.2 }),
        act("dance", { kind: "bounce", excursion: READY_BOUNCE, count: 4 }),
        act("stand", { hold: 4.5 }),
        act(
          "run",
          { to: to(2.2, 7), pace: "sprint" },
          { sync: { of: "pen-kick", event: "start" }, until: { type: "event", event: "leftHeelStrike2" } },
        ),
        act("slidingTackle", {
          feet: "left", side: "right", lean: 0.12, push: 0.14,
          velocity: { x: -0.35, y: 0.4, z: 3.5 }, friction: 0.56, settle: 0.95,
        }),
      ]),
    ],
    // The ball on the spot, ahead of where the kicker's run ends.
    [object("ball", "createSphericalBall", "football", 0, 1.3)],
  ),
  scene(
    {
      id: "golf",
      title: "Golf",
      summary:
        "One golfer takes his driver, addresses the ball and drives it down the fairway; another reads the green and holes her putt.",
      setting: "sport",
      roles: { g1: "golfer", g2: "golfer" },
      needs: [],
    },
    "golf",
    [
      // A right-hander faces +Z across the line, the target to his left
      // (+X); the ball sits off his left heel.
      person("g1", "m1", -1, 0, 0, [
        act("pickUp", {
          prop: "driver",
          hand: "right",
          handle: "primaryGrip",
          lift: 0.05,
          use: { tip: "head", line: "forearm" },
        }),
        act("racket", golfAddress("driver", 0.8)),
        act("golfDrive", GOLF_DRIVE),
        // Turn down the line before looking beyond the head's field of view.
        act("turnInPlace", { facing: { type: "yaw", yaw: 90 }, seconds: 5 }),
        act("look", {
          target: { kind: "point", frame: "world", at: { x: 40, y: 15, z: 0.6 } },
          duration: 1.6,
        }),
      ]),
      // On the green she crouches behind the ball to read the line, then
      // addresses it and rolls it into the cup.
      {
        ...person("g2", "f1", 2.35, 1.1, 0, [
          // Read the line with both hands free to brace on the knees.
          act("crouch", { depth: "full", hold: 1.2 }),
          act("pickUp", {
            prop: "putter",
            hand: "right",
            handle: "primaryGrip",
            lift: 0.05,
            use: { tip: "head", line: "forearm" },
          }),
          act("racket", golfAddress("putter", 0.6)),
          act("golfPutt", GOLF_PUTT),
          act("turnInPlace", { facing: { type: "yaw", yaw: 90 }, seconds: 5 }),
          act("look", { target: { kind: "prop", subject: "green", point: "cup" }, duration: 1.5 }),
        ]),
        y: GREEN_TOP,
      },
    ],
    [
      // Each club stands on its sole beside its golfer's right foot.
      object("driver", "createGolfClub", "driver", -1.35, 0.25),
      {
        ...object("tee", "createGolfTee", undefined, DRIVE_BALL.x, DRIVE_BALL.z, 0, 0, { height: DRIVE_BALL.y }),
        fixed: true,
      },
      object("golfBall", "createBall", "golf", DRIVE_BALL.x, DRIVE_BALL.z, 0, DRIVE_BALL.y),
      { ...object("green", "createPuttingGreen", undefined, 3.4, 1.5, 0, GREEN_TOP), fixed: true },
      object("putter", "createGolfClub", "putter", 2.05, 1.2, 0, GREEN_TOP),
      object("puttBall", "createBall", "golf", PUTT_BALL.x, PUTT_BALL.z, 0, PUTT_BALL.y),
    ],
  ),
  scene(
    {
      id: "gymnastics-hall",
      title: "Gymnastics hall",
      summary:
        "Three gymnasts tumble: cartwheels and handsprings, rolls and a handstand, leaps and saltos.",
      setting: "sport",
      roles: { g1: "gymnast", g2: "gymnast", g3: "gymnast" },
      needs: [],
      view: "side",
    },
    "gymnastics",
    [
      person("g1", "f1", -3, -2, 90, [
        act("tumble", floorTumble("cartwheel", "left", -3, -2, 90)),
        act("tumble", floorTumble("roundOff", "left", -3, -3.61, 90)),
        act("tumble", floorTumble("frontHandspring", "left", -0.8, -3.61, 270)),
        act("gesture", { kind: "cheer" }),
        act("tumble", floorTumble("cartwheel", "right", -3, -3.61, 270)),
        act("tumble", floorTumble("roundOff", "right", -3, -5.22, 270)),
        act("tumble", floorTumble("frontHandspring", "right", -5.2, -5.22, 90)),
        act("gesture", { kind: "cheer" }),
      ]),
      person("g2", "f2", -3, 1, 90, [
        act("forwardRoll"),
        act("backwardRoll"),
        act("handstand", { hold: 0.5 }),
        act("stand", { hold: 0.3 }),
        act("forwardRoll"),
        act("walk", { to: to(-2, 1), face: 90 }),
        act("tumble", floorTumble("cartwheel", "right", -2, 1, 90)),
        act("gesture", { kind: "cheer" }),
      ]),
      // Each standing salto travels about a metre ahead or 0.7 m back, the
      // scene's choice: a stand carries the body little, unlike a run-up.
      person("g3", "m1", -3, 4, 90, [
        ...leap(-1.5, 4, 90),
        ...salto("backSalto", -2.2, 4, 90),
        ...salto("frontSalto", -1.2, 4, 90),
        ...leap(0.3, 4, 90),
        ...salto("frontSalto", 1.3, 4, 90),
        ...salto("backSalto", 0.6, 4, 90),
        act("tumble", floorTumble("cartwheel", "right", 0.6, 4, 90)),
        act("tumble", floorTumble("roundOff", "right", 0.6, 5.61, 90)),
        act("gesture", { kind: "cheer" }),
      ]),
    ],
  ),
  scene(
    {
      id: "high-jump",
      title: "High jump and sprint",
      summary:
        "A jumper warms up and clears the bar with a Fosbury flop; a sprinter dashes and cheers.",
      setting: "sport",
      roles: { hj: "high jumper", pv: "sprinter" },
      needs: [],
      view: "three-quarter",
    },
    "jumps",
    [
      person("hj", "f1", -4, -1.5, 90, [
        act("workout", { kind: "legSwings", count: 4 }),
        act("stand", { hold: 0.3 }),
        act("workout", { kind: "armCircles", count: 1 }),
        act("stand", { hold: 1 }),
        act("gestureClap", {}, { anchor: "hj-clap" }),
        // The approach meets the bar on a curve, then passes the right
        // footfall as the jump's planted entry.
        act(
          "run",
          {
            to: to(-0.62, 0.3),
            via: [to(-3.2, -1.25), to(-2.1, -0.86), to(-1.35, -0.28)],
            pace: "run",
          },
          { until: { type: "event", event: "rightHeelStrike2" } },
        ),
        act(
          "fosburyFlop",
          {
            takeoffFoot: "right",
            // This athlete's authored launch and the mat's response. The
            // flight solver fits the arrival against the real receiving face.
            push: 0.16,
            velocity: { x: 3.8, y: 4.6, z: 0.15 },
            twists: 0.5,
            bar: "bar",
            mat: { type: "site", entity: "mat", site: "surface" },
            frequency: 5,
            travel: 0.3,
            absorb: 0.45,
          },
          { anchor: "hj-flop" },
        ),
      ]),
      person("pv", "m1", -4, 4, 90, [
        act("workout", { kind: "armCircles", count: 2 }),
        act("athletics", { hold: 1 }),
        act("run", { to: to(1, 4), pace: "sprint" }),
        act("stand", { hold: 2 }),
        act("gestureClap", {}, { sync: { of: "hj-clap" } }),
        act("look", { target: at("hj", "face"), cue: "seen", duration: 2 }),
        act(
          "gesture",
          { kind: "fistPump", count: 2, pump: FIST_PUMP },
          { sync: { of: "hj-flop", event: "touchdown" } },
        ),
      ]),
    ],
    // The +X flight reaches the crossbar near its apex, just ahead of the mat.
    [
      {
        ...object("bar", "createHighJump", "highJump", 0, 0, 90, 0, {
          height: 1.4,
        }),
        fixed: true,
      },
      object("mat", "createLandingMat", "highJump", 2.2, 0, 90),
    ],
  ),
  scene(
    {
      id: "relay",
      title: "Relay",
      summary:
        "Four runners pass a mimed baton down the track, and the anchor runs it in and celebrates.",
      setting: "sport",
      roles: {
        r1: "first leg",
        r2: "second leg",
        r3: "third leg",
        r4: "anchor",
      },
      needs: [],
      view: "side",
    },
    "relay",
    [
      // Each pass is run as both runners sprint off together over a 10 m leg
      // in adjacent lanes, timed so the outgoing palm lies squarely inside the
      // incoming runner's reach across all body and proficiency takes.
      person("r1", "m1", -7, 0, 90, [
        act("athletics", { hold: 1.3 }),
        act(
          "sprint",
          { to: to(3, 0) },
          {
            anchor: "rl-leg1",
            over: [
              act("relayIncoming", {
                partner: "r2",
                time: 3.9,
                hand: "right",
                partnerHand: "left",
              }),
            ],
          },
        ),
        act("jog", { to: to(4.5, -1.4), face: 90 }),
        act("rest", { left: "hip", right: "hip", hold: 1.8 }),
        act("walk", { to: to(8, -1.4), face: 90 }),
        act("gesture", { kind: "fistPump", count: 2, pump: FIST_PUMP }),
      ]),
      person("r2", "f1", -6.96, 0.42, 90, [
        // The receiver is on their feet before the first runner starts.
        act("stand", { hold: 0.5 }),
        act(
          "sprint",
          { to: to(3.04, 0.42) },
          {
            sync: { of: "rl-leg1", event: "start" },
            over: [
              act("relayOutgoing", {
                partner: "r1",
                time: 3.9,
                hand: "left",
                palm: RELAY_PALM_LEFT,
              }),
            ],
          },
        ),
        act(
          "sprint",
          { to: to(13.04, 0.42) },
          {
            anchor: "rl-leg2",
            over: [
              act("relayIncoming", {
                partner: "r3",
                time: 6.25,
                hand: "left",
                partnerHand: "right",
              }),
            ],
          },
        ),
        act("jog", { to: to(14.54, 2), face: 90 }),
        act("rest", { left: "hip", right: "hip", hold: 1.8 }),
        act("walk", { to: to(18.34, 2), face: 90 }),
      ]),
      person("r3", "m2", 3.39, 0, 90, [
        act("workout", { kind: "armCircles", count: 1 }),
        act("stand", { hold: 0.5 }),
        act(
          "sprint",
          { to: to(13.39, 0) },
          {
            sync: { of: "rl-leg2", event: "start" },
            over: [
              act("relayOutgoing", {
                partner: "r2",
                time: 6.25,
                hand: "right",
                palm: RELAY_PALM_RIGHT,
              }),
            ],
          },
        ),
        act(
          "sprint",
          { to: to(23.39, 0) },
          {
            anchor: "rl-leg3",
            over: [
              act("relayIncoming", {
                partner: "r4",
                time: 8.15,
                hand: "right",
                partnerHand: "left",
              }),
            ],
          },
        ),
        act("jog", { to: to(24.89, -1.4), face: 90 }),
        act("rest", { left: "hip", right: "hip", hold: 1.8 }),
        act("walk", { to: to(26.19, -1.4), face: 90 }),
      ]),
      person("r4", "f2", 13.88, 0.42, 90, [
        act("workout", { kind: "armCircles", count: 1 }),
        act("workout", { kind: "legSwings", count: 1 }),
        act("stand", { hold: 0.5 }),
        act(
          "sprint",
          { to: to(27.88, 0.42) },
          {
            sync: { of: "rl-leg3", event: "start" },
            over: [
              act("relayOutgoing", {
                partner: "r3",
                time: 8.15,
                hand: "left",
                palm: RELAY_PALM_LEFT,
              }),
            ],
          },
        ),
        act("gesture", { kind: "fistPump", count: 2, pump: FIST_PUMP }),
        act("gesture", { kind: "cheer" }),
      ]),
    ],
  ),
  scene(
    {
      id: "victory-lap",
      title: "Victory lap",
      summary:
        "The winner celebrates and bumps fists with the runner-up; the third grips his shoulder.",
      setting: "sport",
      roles: { w1: "winner", w2: "runner-up", w3: "third" },
      needs: [],
    },
    "victory",
    [
      person("w1", "m1", 0, -5, 0, [
        act("jog", { to: to(0, 0), face: 0 }),
        act("gesture", { kind: "fistPump", count: 3, pump: FIST_PUMP }),
        act("gesture", { kind: "cheer" }),
        act("fistBump", { partner: "w2" }),
        act("gestureWave", { count: 3 }),
        act("gesture", { kind: "fistPump", count: 2, pump: FIST_PUMP }),
      ]),
      // The third keeps his distance until he comes in for the hand on the
      // shoulder.
      person("w2", "f1", 0.8, 0.3, 300, [
        act("rest", { left: "hip", right: "hip", hold: 1.6 }),
        act("gestureClap"),
        act("rest", { left: "hip", right: "hip", hold: 1.6 }),
        act("gestureClap"),
        act("rest", { left: "hip", right: "hip", hold: 1.2 }),
        act("fistBump", { partner: "w1" }),
        act("thumbsUp"),
        act("rest", { left: "hip", right: "hip", hold: 1.6 }),
        act("gestureClap"),
      ]),
      person("w3", "m2", -1.6, 0.05, 90, [
        act("rest", { left: "behindHead", right: "behindHead" }),
        act("walk", { to: to(-0.56, 0.05), face: 90 }),
        act("firmPress", { target: at("w1", "shoulderRight") }),
        act("step", { direction: "back", steps: 2 }),
        act("gestureClap"),
        act("rest", { left: "hip", right: "hip", hold: 1.2 }),
        act("thumbsUp"),
        act("gestureClap"),
      ]),
    ],
  ),
  scene(
    {
      id: "ball-yard",
      title: "Ball yard",
      summary:
        "A catcher takes a throw and passes it to a kicker, who lets it down and cheers his second kick.",
      setting: "sport",
      roles: { th: "thrower", ca: "catcher", ki: "kicker" },
      needs: [],
    },
    "ball-yard",
    [
      person("th", "m1", 0, 0, 0, [
        act("pickUp", { prop: "handball", handle: "grip", hand: "right" }),
        act(
          "ballSport",
          {
            kind: "handballThrow",
            hand: "right",
            prop: "handball",
            at: { x: 0, y: 1.3, z: 4.45 },
            flightDuration: YARD_THROW_SECONDS,
          },
          { anchor: "th" },
        ),
        act("run", { to: to(0, 1.6), pace: "jog" }),
        act("gestureBeckon"),
        ...leap(0, 1.8, 0),
        act("jog", { to: to(-1.5, 2.6), face: 45 }),
        act("gesture", { kind: "fistPump", count: 3, pump: FIST_PUMP }),
        act("walk", { to: to(-0.4, 1.8), face: 0 }),
      ]),
      person("ca", "f1", 0, 5, 180, [
        act(
          "catchObject",
          { partner: { performer: "th", action: "th" }, give: 1.15, ball: "handball", intercept: YARD_THROW_SECONDS },
        ),
        act(
          "chestPass",
          {
            prepare: 0.37, attack: 0.24, follow: 0.22, hold: 0.85, relax: 0.34, depth: 0.025, pitch: 6,
            prop: "handball",
            at: { x: 1.45, y: 1.3, z: 2 },
            flightDuration: YARD_PASS_SECONDS,
          },
          { anchor: "by-pass" },
        ),
        act("gestureClap"),
        ...leap(0, 4.6, 180),
        act("jog", { to: to(-0.8, 5.4), face: 180 }),
        act("gesture", { kind: "fistPump", count: 3, pump: FIST_PUMP }),
        act("rest", { left: "hip", right: "hip", hold: 1.6 }),
      ]),
      person("ki", "m2", 2, 2, 270, [
        act("kickBall", {
          ball: "football",
          speed: YARD_KICK_SPEED,
          ...INSTEP_KICK,
        }),
        act("gestureBeckon"),
        act(
          "catchObject",
          { partner: { performer: "ca", action: "by-pass" }, give: 1.15, ball: "handball", intercept: YARD_PASS_SECONDS },
        ),
        // He lets the caught ball down to the ground beside his way, so his
        // hands are free to cheer. The aim is the ball's centre as it lands.
        act("chestPass", {
          prepare: 0.37, attack: 0.24, follow: 0.22, hold: 0.85, relax: 0.34, depth: 0.025, pitch: 6,
          prop: "handball",
          at: { x: 1.1, y: 0.1, z: 2.3 },
          flightDuration: 0.5,
        }),
        act("walk", { to: to(2, 1.3), face: 270 }),
        act("kickLeft", {
          ball: "football2",
          speed: YARD_KICK_SPEED,
          ...INSTEP_KICK,
        }),
        act("gestureCheer"),
        act("jog", { to: to(0.8, 1.6), face: 270 }),
      ]),
    ],
    // The thrower picks the handball up from his feet; the footballs kicked
    // lie ahead of the kicker, the second where he steps to.
    [
      object("handball", "createSphericalBall", "handball", 0, 0.3),
      object("football", "createSphericalBall", "football", 1.7, 2),
      object("football2", "createSphericalBall", "football", 1.7, 1.3),
    ],
  ),
  scene(
    {
      id: "martial-forms",
      title: "Martial arts forms",
      summary:
        "Three students run punches, blocks and stances in different orders, then bow together.",
      setting: "sport",
      roles: { k1: "student", k2: "student", k3: "student" },
      needs: [],
    },
    "forms",
    [
      person("k2", "f1", 0, 0, 0, [
        act("frontStance", { hold: 0.5 }),
        act("workout", { kind: "lowBlock", count: 2 }),
        act("workout", { kind: "risingBlock", count: 2 }),
        act("martialArt", { kind: "horseStance", hold: 1 }),
        act("karatePunches", { count: 4 }),
        // The group bows after the last student finishes resetting to stand.
        act("stand", { hold: 0.5 }, { anchor: "mf-ready" }),
        act("gesture", { kind: "bow" }),
      ]),
      person("k1", "m1", -1.2, 0, 0, [
        act("martialArt", { kind: "horseStance", hold: 1 }),
        act("karatePunches", { count: 4 }),
        act("frontStance", { hold: 0.5 }),
        act("workout", { kind: "lowBlock", count: 2 }),
        act("workout", { kind: "risingBlock", count: 2 }),
        act("gesture", { kind: "bow" }, { sync: { of: "mf-ready", event: "end" } }),
      ]),
      person("k3", "m2", 1.2, 0, 0, [
        act("martialArt", { kind: "taiChiTransfer" }, { anchor: "mf-tai" }),
        act(
          "martialArt",
          { kind: "horseStance", hold: 1.5 },
          { sync: { of: "mf-tai", event: "relax" } },
        ),
        act("stand", { hold: 3 }),
        act("gesture", { kind: "bow" }, { sync: { of: "mf-ready", event: "end" } }),
      ]),
    ],
  ),
  scene(
    {
      id: "throwing-circle",
      title: "Throwing circle",
      summary:
        "A hammer thrower rehearses two turns, picks up the hammer and releases it after three turns.",
      setting: "sport",
      roles: { thr: "hammer thrower" },
      needs: [],
    },
    "throwing-circle",
    [
      person("thr", "m2", 0, -2.2, 0, [
        act("walk", { to: to(0, 0), face: 0 }),
        act("workout", { kind: "armCircles", count: 2 }),
        act("hammerTurn", hammerTurn(2, false)),
        act("walk", { to: to(0, 0), face: 0 }),
        act("stand", { hold: 0.4 }),
        act("pickUp", { prop: "hammer", hand: "right", handle: "handle", along: 0.65, lift: 0.08 }),
        act("hammerTurn", hammerTurn(3, true), { anchor: "hammer-release" }),
        act("look", {
          target: { kind: "prop", subject: "hammer", point: "head" },
          duration: 1.2,
        }),
        act("gesture", { kind: "fistPump", count: 3, pump: FIST_PUMP }),
      ]),
    ],
    [object("hammer", "createHammerThrow", "men", -0.35, 0.32)],
  ),
];
