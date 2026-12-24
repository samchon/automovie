import type { IScene } from "../structures/IScene";
import { prepareTabletop } from "./prepareTabletop";
import { SceneBuild } from "./SceneBuild";
import { AutoMovieMotionHumanFrame } from "@automovie/motions";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, counter, object, person, scene, staged, world }: typeof SceneBuild = SceneBuild;

/** Degrees the hammer is lifted for a tap that only sets the nail: its head clears the nail by a few centimetres. */
const TAP_SWING: number = 10;

/** Degrees the hammer is lifted for a blow that drives the nail, higher than for a tap. */
const DRIVE_SWING: number = 17;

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
  staged(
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
    { lee: "f1" },
    ({ lee }, compiler) => {
      const right: number = -lee.measure.shoulderHalfWidth;
      const bench = SceneBuild.before(object("bench", "createTable", "counter", 0, 0, 0, 0, { length: 1.8, mass: 65 }),
        { x: 0, z: 0, yaw: 0, measure: lee.measure }, {}, compiler);
      const top = prepareTabletop(bench, compiler);
      const patted = top.target(right, 0.0875);
      return {
        performers: [
          person("lee", lee.body, 0, 0, 0, [
            act("wipe", {
              on: top.target(right, 0.1375),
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
                  target: patted,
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
            act("casualStretch", { ...SCENE_GESTURES.neckRoll, repeat: { ...SCENE_GESTURES.neckRoll.repeat, count: 2 } }),
            act("casualStretch", { ...SCENE_GESTURES.shoulderRoll, repeat: { ...SCENE_GESTURES.shoulderRoll.repeat, count: 2 } }),
            act("rest", { left: "hip", hold: 0.8, approach: 0.35 }),
            act("touch", {
              approach: 0.35,
              hold: 0.25,
              withdraw: 0.35,
              hands: [
                {
                  side: "right",
                  surface: "palm",
                  target: patted,
                },
              ],
            }),
          ]),
        ],
        objects: [bench],
      };
    },
  ),
  staged(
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
    { tai: "f2" },
    ({ tai }, compiler) => ({ performers: [
      person("tai", tai.body, 0, 0, 0, [
        act("look", { target: { type: "site", entity: "hat", site: "hold" }, rise: 0.3, hold: 0.4, fall: 0.3 }),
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
            at: { type: "region", region: "crown" },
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
            type: "proportional",
            of: { type: "site", site: "crown" },
            axes: "of",
            y: { shares: { handBreadth: 1.75 } },
            z: { shares: { handBreadth: 0.5 } },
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
    objects: counter("counter", { x: 0, z: 0, yaw: 0, measure: tai.measure }, [{
      subject: "hat", producer: "createHat", side: "left",
      params: { style: "brimHat", width: 0.333, depth: 0.188, height: 0.105, thickness: 0.004, mass: 0.12 },
    }], compiler) }),
  ),
  staged(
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
    { pat: "f1" },
    ({ pat }, compiler) => {
      const right: number = -pat.measure.shoulderHalfWidth;
      const bench = SceneBuild.before(object("bench", "createTable", "counter", 0, 0, 0, 0, { length: 1.8, mass: 65 }),
        { x: 0, z: 0, yaw: 0, measure: pat.measure }, { gap: SceneBuild.STEP_BACK }, compiler);
      const top = prepareTabletop(bench, compiler);
      // The nail stands on the bench top ahead of the right hand.
      const nail = top.target(right / 2, 0.0675);
      /** Where the hammer lies and is laid back. */
      const laid = [right, 0.0875] as const;
      return {
        performers: [
          person("pat", pat.body, 0, 0, 0, [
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
              on: nail,
              count: 2,
              cycleSeconds: 0.45,
              approach: 0.45,
              recover: 0.45,
              stroke: { type: "pivot", angle: TAP_SWING },
            }),
            act("look", { target: nail, rise: 0.25, hold: 0.3, fall: 0.25 }),
            act("useTool", {
              prop: "hammer",
              side: "right",
              on: nail,
              count: 7,
              cycleSeconds: 0.4,
              approach: 0.45,
              recover: 0.45,
              stroke: { type: "pivot", angle: DRIVE_SWING },
            }),
            act("touch", {
              approach: 0.35,
              hold: 0.3,
              withdraw: 0.35,
              hands: [
                {
                  side: "left",
                  surface: "palm",
                  target: nail,
                },
              ],
            }),
            act("useTool", {
              prop: "hammer",
              side: "right",
              on: nail,
              count: 2,
              cycleSeconds: 0.45,
              approach: 0.45,
              recover: 0.45,
              stroke: { type: "pivot", angle: TAP_SWING },
            }),
            act("putDown", {
              type: "world",
              prop: "hammer",
              hand: "right",
              to: top.at(...laid),
              carry: 0.45,
              releaseSeconds: 0.2,
              release: 0.35,
              setback: 0.05,
              retreat: 0.05,
            }),
            act("rubHands", SCENE_GESTURES.rubHands),
          ]),
        ],
        objects: [
          bench,
          // The hammer's +Y working line lies forward on the bench.
          top.lay({
            subject: "hammer", producer: "createHammer",
            params: { length: 0.32, gripDiameter: 0.028, mass: 0.6, headMass: 0.45 },
            rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
          }, ...laid),
        ],
      };
    },
  ),
];
