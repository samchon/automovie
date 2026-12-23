import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { AutoMovieMotionHumanFrame } from "@automovie/motions";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, object, person, scene }: typeof SceneBuild = SceneBuild;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

/** A world-space frame target facing upward (+Y). */
function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

/** The nail the carpenter drives, on the bench top ahead of the right hand. */
const NAIL: IAutoMovieMotionFrameTarget = world(-0.1, SceneBuild.COUNTER_TOP, 0.4);

const NECK_ORBIT = {
  enter: { duration: 0.35, angles: { head: [10, 12, 0] as const } },
  peak: { duration: 0.35, angles: { head: [-8, 0, 0] as const } },
  leave: { duration: 0.4, peak: 0.2, angles: { head: [10, -12, 0] as const } },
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
 * Upper-body gestures, rests, touches and tool use in four everyday sequences:
 * a speaker's explanation, a worker's break at a bench, a hat chosen and worn,
 * and a nail driven with a held hammer. Open targets are finite world points,
 * and prop rows follow the pick-up that establishes their hold.
 */
export const SCENES_UPPER: readonly IScene[] = [
  scene(
    {
      id: "upper-explanation",
      title: "A short explanation",
      summary:
        "A speaker waves, opens his palms, points, counts to three, nods and gives a thumbs up.",
      setting: "everyday",
      roles: { sam: "speaker" },
      needs: [],
    },
    "upper-explanation",
    [
      person("sam", "m1", 0, 0, 0, [
        act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 2 } }),
        act("palmsUp", { ...SCENE_GESTURES.palmsUp, hold: 0.3 }),
        act(
          "gesture",
          { ...SCENE_GESTURES.point, target: AutoMovieMotionHumanFrame.of({ target: { kind: "point", at: { x: -0.18, y: 1.35, z: 0.45 }, frame: "world" } }) },
        ),
        act("enumerate", SCENE_GESTURES.enumerate),
        act("nod", { ...SCENE_GESTURES.nod, count: 2 }),
        act("gestureThumbsUp", SCENE_GESTURES.sign),
        act("rest", { hold: 0.8 }),
      ]),
    ],
  ),
  scene(
    {
      id: "upper-bench-break",
      title: "A pause at the bench",
      summary:
        "A worker wipes the bench, rolls her neck and shoulders and pats the bench to end her break.",
      setting: "work",
      roles: { lee: "worker" },
      needs: [],
    },
    "upper-bench-break",
    [
      person("lee", "f1", 0, 0, 0, [
        act("wipe", {
          on: world(-0.18, SceneBuild.COUNTER_TOP, 0.35),
          hand: "right",
          count: 1,
          radius: 0.09,
          speed: 0.45,
          approachSeconds: 0.45,
          recoverSeconds: 0.45,
        }),
        act("touch", {
          approach: 0.35,
          hold: 0.2,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: world(-0.18, SceneBuild.COUNTER_TOP, 0.3),
            },
          ],
        }),
        act("handToFace", {
          approach: 0.35,
          recover: 0.35,
          region: "mouth",
          contact: "wipe",
          arrival: "atMouth",
          strokeSeconds: 0.6,
          hold: 0,
          hand: "right",
        }),
        act("selfAction", {
          kind: "neckRoll",
          approach: 0.25,
          settle: 0.2,
          recover: 0.25,
          orbits: [NECK_ORBIT, NECK_ORBIT],
        }),
        act("selfAction", {
          kind: "shoulderRoll",
          approach: 0.25,
          settle: 0.2,
          recover: 0.25,
          orbits: [SHOULDER_ORBIT, SHOULDER_ORBIT],
        }),
        act("rest", { left: "hip", hold: 0.8, approach: 0.35 }),
        act("touch", {
          approach: 0.35,
          hold: 0.25,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: world(-0.18, SceneBuild.COUNTER_TOP, 0.3),
            },
          ],
        }),
      ]),
    ],
    [object("bench", "createTable", "counter", 0, 0.53, 180, 0, { length: 1.8, mass: 65 })],
  ),
  scene(
    {
      id: "upper-hat",
      title: "Choosing a hat",
      summary:
        "A guest studies a hat, puts it on, checks it in a mirror and gives a victory sign.",
      setting: "everyday",
      roles: { tai: "guest" },
      needs: [],
    },
    "upper-hat",
    [
      person("tai", "f2", 0, 0, 0, [
        act("look", { target: world(0.18, 1, 0.3), rise: 0.3, hold: 0.4, fall: 0.3 }),
        act("rest", { right: "chinRest", hold: 1, approach: 0.35 }),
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
        act("dressHat", {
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

        // A mirror would stand ahead of her: she checks the hat in it.
        act("look", { target: world(0, 1.6, 1.2), rise: 0.3, hold: 0.4, fall: 0.3 }),
        act("rest", { left: "hip", hold: 0.8, approach: 0.35 }),
        act("chinLift", SCENE_GESTURES.chinLift),
        act("bow", { ...SCENE_GESTURES.bow, degrees: 20 }),
        act("gestureVictorySign", SCENE_GESTURES.victorySign),
        act("nod", { ...SCENE_GESTURES.nod, count: 1 }),
        act("rest", { hold: 0.8 }),
      ]),
    ],
    [
      // Keep the existing dressing scene's left-hand counter and hat placement.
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
      id: "upper-hammer",
      title: "Driving a nail",
      summary:
        "A carpenter sets a nail with two taps, drives it with seven blows and lays the hammer down.",
      setting: "work",
      roles: { pat: "carpenter" },
      needs: [],
    },
    "upper-hammer",
    [
      person("pat", "f1", 0, 0, 0, [
        act("pickUp", {
          prop: "hammer",
          handle: "grip",
          hand: "right",
          lift: 0.08,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
          use: { tip: "face", line: "square" },
        }),
        act("useTool", {
          prop: "hammer",
          side: "right",
          on: NAIL,
          count: 2,
          cycleSeconds: 0.45,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "pivot", angle: 0.16 },
        }),
        act("look", { target: NAIL, rise: 0.25, hold: 0.3, fall: 0.25 }),
        act("useTool", {
          prop: "hammer",
          side: "right",
          on: NAIL,
          count: 7,
          cycleSeconds: 0.4,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "pivot", angle: 0.22 },
        }),
        act("touch", {
          approach: 0.35,
          hold: 0.3,
          withdraw: 0.35,
          hands: [
            {
              side: "left",
              surface: "palm",
              target: world(-0.1, SceneBuild.COUNTER_TOP, 0.4),
            },
          ],
        }),
        act("useTool", {
          prop: "hammer",
          side: "right",
          on: NAIL,
          count: 2,
          cycleSeconds: 0.45,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "pivot", angle: 0.16 },
        }),
        act("putDown", {
          type: "world",
          prop: "hammer",
          hand: "right",
          to: { x: -0.18, y: SceneBuild.COUNTER_TOP, z: 0.42 },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        act("rubHands", SCENE_GESTURES.rubHands),
      ]),
    ],
    [
      object("bench", "createTable", "counter", 0, 0.65, 180, 0, { length: 1.8, mass: 65 }),

      // The hammer's +Y working line lies forward on the bench.
      {
        ...object(
          "hammer",
          "createHammer",
          undefined,
          -0.18,
          0.42,
          0,
          SceneBuild.COUNTER_TOP,
          { length: 0.32, gripDiameter: 0.028, mass: 0.6, headMass: 0.45 },
        ),
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    ],
  ),
];
