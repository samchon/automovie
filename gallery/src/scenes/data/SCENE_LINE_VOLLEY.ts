import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";
import { AutoMovieMotionHumanFrame, AutoMovieMotionHumanRifle } from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, object, person, scene, to }: typeof SceneBuild = SceneBuild;

interface ISoldierSpec {
  readonly subject: string;
  readonly body: string;
  readonly x: number;
  readonly proficiency: IPlaygroundComposition.Proficiency;
}

/** Five elite soldiers on the left wing and five militia on the right wing. */
const SOLDIERS: readonly ISoldierSpec[] = [
  { subject: "e1", body: "m1", x: -3.2, proficiency: "elite" },
  { subject: "e2", body: "m2", x: -2.5, proficiency: "elite" },
  { subject: "e3", body: "f1", x: -1.8, proficiency: "elite" },
  { subject: "e4", body: "m1", x: -1.1, proficiency: "elite" },
  { subject: "e5", body: "f2", x: -0.4, proficiency: "elite" },
  { subject: "m1", body: "m2", x: 0.6, proficiency: "novice" },
  { subject: "m2", body: "f1", x: 1.3, proficiency: "novice" },
  { subject: "m3", body: "m1", x: 2.0, proficiency: "novice" },
  { subject: "m4", body: "f2", x: 2.7, proficiency: "novice" },
  { subject: "m5", body: "m2", x: 3.4, proficiency: "novice" },
];

const VOLLEY = AutoMovieMotionHumanRifle.prepareVolleyTrack({
  bpm: 120,
  beats: 16,
  orders: [
    { word: "makeReady", time: 3.6, caution: 0.5 },
    { word: "present", time: 5.2, caution: 0.5 },
    { word: "fire", time: 6.8, caution: 0.4 },
  ],
  soldiers: SOLDIERS.map(({ subject }): string => subject),
  misfireCount: 5,
  seed: "line-volley",
});

/** Target point downrange for each soldier's file, world metres. */
function aimPoint(x: number): SceneBuild.PointTarget {
  return { kind: "point", at: { x, y: 1.45, z: 12 }, frame: "world" };
}

/** Aimed butt frame along the soldier's firing line downrange. */
function rifleGoal(x: number): IAutoMovieMotionFrameTarget {
  return {
    type: "aimed",
    at: { type: "site", site: "shoulderRight" },
    toward: {
      type: "world",
      transform: { position: { x, y: 1.45, z: 12 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    roll: { type: "root" },
  };
}

/** Recoil frame lifting slightly aft of the firing line. */
function rifleRecoil(goal: IAutoMovieMotionFrameTarget): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: goal,
    transform: { position: { x: 0, y: 0.02, z: -0.04 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/**
 * Line volley: an elite wing and a militia wing march forward in step to the
 * drum, take up their percussion rifles, halt, make ready, present and fire on
 * the officer's commands, with five seeded misfires.
 */
export const SCENE_LINE_VOLLEY: IScene = scene(
  {
    id: "line-volley",
    title: "Line volley, elite against militia",
    summary:
      "A battalion marches in step to the drum, halts, makes ready, presents and fires: tight for the elite, ragged for the militia, five misfires chosen by the seed.",
    setting: "troops",
    roles: {
      officer: "officer",
      drummer: "drummer",
      ...Object.fromEntries(
        SOLDIERS.map(({ subject, proficiency }) => [
          subject,
          proficiency === "elite" ? "elite infantryman" : "militia infantryman",
        ]),
      ),
    },
    needs: [],
    view: "three-quarter",
  },
  "line-volley",
  [
    person("officer", "m1", -4.4, 0.8, 0, [
      act("stand", { hold: 3.1 }),
      act("gesture", { ...SCENE_GESTURES.point, target: AutoMovieMotionHumanFrame.of({ target: aimPoint(0) }), hold: 1.0 }, {
        sync: { of: "officer", event: "makeReadyCaution" },
      }),
      act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 1 } }, {
        sync: { of: "officer", event: "fire" },
      }),
    ]),
    person("drummer", "m2", 4.4, 0.8, 0, [
      act("stand", { hold: 8.0 }),
    ]),
    ...SOLDIERS.map(({ subject, body, x, proficiency }): SceneBuild.Performer => {
      const rifle: string = `rifle-${subject}`;
      const goal: IAutoMovieMotionFrameTarget = rifleGoal(x);
      return person(
        subject,
        body,
        x,
        -1.6,
        0,
        [
          act("walk", { to: to(x, 0), cadence: { cue: "drum" } }),
          act("pickUp", {
            prop: rifle,
            handle: "grip",
            hand: "right",
            lift: 0,
            reach: 0.4,
            use: { tip: "muzzle", line: "forearm" },
          }),
          act(
            "makeReady",
            { rifle, hand: "right", goal, blade: 25, raise: 0.45, hold: 0.4 },
            { sync: { of: "officer", event: "makeReady", latency: "reaction" } },
          ),
          act(
            "presentRifle",
            { rifle, hand: "right", goal, blade: 25, raise: 0.45, hold: 0.5 },
            { sync: { of: "officer", event: "present", latency: "reaction" } },
          ),
          act(
            "fireRifle",
            {
              rifle,
              hand: "right",
              goal,
              blade: 25,
              hold: 0.4,
              press: 0.12,
              rise: 0.08,
              recover: 0.3,
              recoil: rifleRecoil(goal),
              outcome: VOLLEY.misfires,
              misfire: { goal, recover: 0.35 },
            },
            { sync: { of: "officer", event: "fire", latency: "reaction" } },
          ),
        ],
        proficiency,
      );
    }),
  ],
  [
    object("drum", "createSideDrum", undefined, 4.4, 1.25, 0, 0.8),
    ...SOLDIERS.map(({ subject, x }) =>
      object(`rifle-${subject}`, "createStagePercussionRifle", undefined, x - 0.18, 0.02, 0, 0.98),
    ),
  ],
  [],
  [],
  { drum: VOLLEY.drum, officer: VOLLEY.commands },
);
