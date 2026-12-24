import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";
import { AutoMovieMotionHumanRifle } from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, belted, object, person, staged, to }: typeof SceneBuild = SceneBuild;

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

/** The chest of the enemy file opposite a file, 12 m down the range. */
function enemy(x: number): IAutoMovieMotionFrameTarget {
  return SceneBuild.world(x, 1.45, 12);
}

/** Aimed butt frame along the soldier's firing line downrange. */
function rifleGoal(x: number): IAutoMovieMotionFrameTarget {
  return {
    type: "aimed",
    at: { type: "site", site: "shoulderRight" },
    toward: enemy(x),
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
 * drum with their percussion rifles at the hip, halt, take them up, make ready,
 * present and fire on the officer's commands, with five seeded misfires.
 */
export const SCENE_LINE_VOLLEY: IScene = staged(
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
  {
    officer: "m1",
    drummer: "m2",
    ...Object.fromEntries(SOLDIERS.map(({ subject, body }) => [subject, body])),
  } as Readonly<Record<string, string>>,
  (cast, compiler) => ({ performers: [
    person("officer", cast.officer!.body, -4.4, 0.8, 0, [
      act("stand", { hold: 3.1 }),
      act("gesture", { ...SCENE_GESTURES.point, target: enemy(0), hold: 1.0 }, {
        sync: { of: "officer", event: "makeReadyCaution" },
      }),
      act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 1 } }, {
        sync: { of: "officer", event: "fire" },
      }),
    ]),
    person("drummer", cast.drummer!.body, 4.4, 0.8, 0, [
      act("stand", { hold: 8.0 }),
    ]),
    ...SOLDIERS.map(({ subject, x, proficiency }): SceneBuild.Performer => {
      const rifle: string = `rifle-${subject}`;
      const goal: IAutoMovieMotionFrameTarget = rifleGoal(x);
      return person(
        subject,
        cast[subject]!.body,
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
  objects: [
    drum(compiler),
    // Each hangs by its wrist where the right hand takes it, the muzzle ahead.
    ...SOLDIERS.map(({ subject }) => belted(
      { subject: `rifle-${subject}`, producer: "createStagePercussionRifle", by: "grip" },
      subject, cast[subject]!.measure, "right", compiler,
    )),
  ],
  cues: { drum: VOLLEY.drum, officer: VOLLEY.commands },
  }),
);

/** The drum hung upright before the drummer: the near edge of its head at the belt line, just off the pelvis. */
function drum(compiler: AutoMovieCompiler): IPlaygroundComposition.IObject {
  const hung: IPlaygroundComposition.IObject = object("drum", "createSideDrum", undefined, 0, 0);
  const { declaration } = SceneArchetype.model(hung, undefined, compiler);
  const { min, max } = ArchetypeRegistry.drawable(compiler.model.product(declaration, { type: "restExtent" }));
  return {
    ...hung,
    worn: {
      subject: "drummer",
      bone: "hips",
      offset: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      hip: { side: "right", height: 0.05, ahead: 90, room: 0.02, mouth: { x: 0, y: max.y, z: min.z } },
    },
  };
}
