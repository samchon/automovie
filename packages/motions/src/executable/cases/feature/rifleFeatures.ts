import { AutoMovieArchetypeStagePercussionRifle } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRifle } from "../../../templates/firearm/rifle/AutoMovieMotionHumanRifle";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IRifleStage {
  rifle?: IAutoMovieModelDeclaration;
  makeReady?: Omit<AutoMovieMotionHumanRifle.IRaise, "rifle">;
  presentRifle?: Omit<AutoMovieMotionHumanRifle.IRaise, "rifle">;
  fireRifle?: Omit<AutoMovieMotionHumanRifle.IDischarge, "rifle">;
  misfireRifle?: Omit<AutoMovieMotionHumanRifle.IMisfireRifle, "rifle">;
}

/**
 * A rifleman takes a percussion rifle in the trigger hand. Shouldered, both
 * hands hold it, the trigger hand by its grip and the other by its fore-end,
 * and it stays in both through the shot, or through a press whose cap fails.
 * In a line volley, each soldier presents and presses on the officer's words
 * of command, and only the soldiers the drawn chance names fail.
 */
export function rifleFeatures(stage: IRifleStage = {}): readonly IMotionFeatureCase[] {
  const gun = (subject: string, x: number) =>
    rifle(subject, x, stage.rifle ?? DEFAULT_RIFLE_MODEL);
  return [
    {
      name: "rifle-make-ready",
      location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 36, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [gun("rifle", 0)]; },
      get composition() {
        return held("a", "rifle").play({
          id: "makeReady",
          location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 42, column: 11 },
          ...AutoMovieMotionHumanRifle.makeReady({
            ...(stage.makeReady ?? DEFAULT_MAKE_READY),
            rifle: "rifle",
          }),
        });
      },
      promises: [supported("makeReady", "ready")],
    },
    {
      name: "rifle-present",
      location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 53, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [gun("rifle", 0)]; },
      get composition() {
        return held("a", "rifle").play({
          id: "presentRifle",
          location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 59, column: 11 },
          ...AutoMovieMotionHumanRifle.presentRifle({
            ...(stage.presentRifle ?? DEFAULT_PRESENT),
            rifle: "rifle",
          }),
        });
      },
      promises: [
        supported("presentRifle", "presented"),
        {
          type: "meet",
          a: { type: "socket", socket: "gripLeft" },
          b: { type: "site", prop: "rifle", site: "foreEnd" },
          during: { type: "at", instants: [at("a", "presentRifle", "presented")] },
        },
      ],
    },
    {
      name: "rifle-fire",
      location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 77, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [gun("rifle", 0)]; },
      get composition() {
        return held("a", "rifle")
          .play({
            id: "presentRifle",
            location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 84, column: 13 },
            ...AutoMovieMotionHumanRifle.presentRifle({
              ...(stage.presentRifle ?? DEFAULT_PRESENT),
              rifle: "rifle",
            }),
          })
          .play({
            id: "fireRifle",
            location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 92, column: 13 },
            ...AutoMovieMotionHumanRifle.fireRifle({
              ...(stage.fireRifle ?? DEFAULT_FIRE),
              rifle: "rifle",
            }),
          });
      },
      promises: [
        {
          type: "order",
          instants: [
            at("a", "presentRifle", "presented"),
            at("a", "fireRifle", "break"),
          ],
        },
        supported("fireRifle", "risen"),
      ],
    },
    {
      name: "rifle-misfire",
      location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 112, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [gun("rifle", 0)]; },
      get composition() {
        return held("a", "rifle")
          .play({
            id: "presentRifle",
            location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 119, column: 13 },
            ...AutoMovieMotionHumanRifle.presentRifle({
              ...(stage.presentRifle ?? DEFAULT_PRESENT),
              rifle: "rifle",
            }),
          })
          .play({
            id: "misfireRifle",
            location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 127, column: 13 },
            ...AutoMovieMotionHumanRifle.misfireRifle({
              ...(stage.misfireRifle ?? DEFAULT_MISFIRE),
              rifle: "rifle",
            }),
          });
      },
      promises: [
        {
          type: "order",
          instants: [
            at("a", "presentRifle", "presented"),
            at("a", "misfireRifle", "misfire"),
          ],
        },
        supported("misfireRifle", "misfire"),
      ],
    },
    volley(stage),
  ];
}

/**
 * Two soldiers abreast present on the word `present` and press on the word
 * `fire`. The volley's chance names soldier `a` alone and fails one cap, so `a`
 * misfires and `b`, whom it does not name, fires.
 */
function volley(stage: IRifleStage): IMotionFeatureCase {
  const track: AutoMovieMotionHumanRifle.IVolleyTracked =
    AutoMovieMotionHumanRifle.prepareVolleyTrack({
      bpm: 120,
      beats: 8,
      orders: [
        { word: "present", time: PRESENT },
        { word: "fire", time: FIRE, caution: 1 },
      ],
      soldiers: ["a"],
      misfireCount: 1,
    });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  return {
    name: "rifle-volley",
    location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 165, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: FILE, y: 0, z: 0 }, yaw: 0 },
    ],
    get props() {
      const model = stage.rifle ?? DEFAULT_RIFLE_MODEL;
      return [rifle("rifle", 0, model), rifle("rifleB", FILE, model)];
    },
    cues: { drum: track.drum, commands: track.commands },
    get composition() {
      const present = stage.presentRifle ?? DEFAULT_PRESENT;
      const fire = stage.fireRifle ?? DEFAULT_FIRE;
      const misfire = stage.misfireRifle?.misfire ?? DEFAULT_MISFIRE.misfire;
      const soldier = (subject: string, prop: string): AutoMovieMotionHumanChainCore =>
        held(subject, prop)
          .play({
            id: "presentRifle",
            location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 183, column: 13 },
            ...AutoMovieMotionHumanRifle.presentRifle({ ...present, rifle: prop }),
          })
          .sync({ type: "cue", track: "commands", event: "present", index: 0 })
          .play({
            id: "fireRifle",
            location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 189, column: 13 },
            ...AutoMovieMotionHumanRifle.fireRifle({ ...fire, rifle: prop, outcome: track.misfires, misfire }),
          })
          .sync({ type: "cue", track: "commands", event: "fire", index: 0 });
      return [soldier("a", "rifle"), soldier("b", "rifleB")];
    },
    promises: [
      {
        type: "order",
        instants: [
          at("a", "presentRifle", "presented"),
          at("a", "fireRifle", "misfire"),
        ],
      },
      {
        type: "order",
        instants: [
          at("b", "presentRifle", "presented"),
          at("b", "fireRifle", "break"),
        ],
      },
      {
        type: "last",
        from: start,
        to: at("a", "presentRifle", "presented"),
        minimum: PRESENT,
      },
      {
        type: "last",
        from: start,
        to: at("a", "fireRifle", "misfire"),
        minimum: FIRE,
      },
      {
        type: "last",
        from: start,
        to: at("b", "fireRifle", "break"),
        minimum: FIRE,
      },
    ],
  };
}

/** The soldier stands and takes the rifle by its grip in the right hand. */
function held(subject: string, prop: string): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject)
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 237, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUp",
      location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 242, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop, handle: "grip", hand: "right", lift: 0, reach: 0.35, gripClosed: 0 }),
    });
}

/** The support hand holds the rifle at an instant of an action. */
function supported(
  action: string,
  event: string,
): IMotionFeatureCase["promises"][number] {
  return {
    type: "contact",
    part: "leftHand",
    kind: "grip",
    with: "rifle",
    open: true,
    during: { type: "at", instants: [at("a", action, event)] },
  };
}

/** An event of a soldier's action. */
function at(
  subject: string,
  action: string,
  event: string,
): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event, action };
}

/**
 * A percussion rifle lying at the right hand's reach of a soldier who stands
 * `x` metres along the line.
 */
function rifle(
  subject: string,
  x: number,
  model: IAutoMovieModelDeclaration,
): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location: { file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts", line: 282, column: 5 },
    subject: model,
    frame: { position: { x: x - 0.2, y: 1.15, z: 0.02 }, rotation: IDENTITY },
    fixed: false,
  });
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const BORE_FORWARD: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
  AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
  AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
);

function buttGoal(y: number, pitchDegrees: number): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: { type: "root" },
    transform: {
      position: { x: -0.14, y, z: 0.02 },
      rotation: AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(pitchDegrees),
        BORE_FORWARD,
      ),
    },
  };
}

const AIM_GOAL: IAutoMovieMotionFrameTarget = buttGoal(1.4, 0);

const DEFAULT_MAKE_READY: NonNullable<IRifleStage["makeReady"]> = {
  goal: buttGoal(1.22, -25),
  yaw: -20,
  raise: 0.5,
  hold: 0.5,
};

const DEFAULT_PRESENT: NonNullable<IRifleStage["presentRifle"]> = {
  goal: AIM_GOAL,
  yaw: -25,
  raise: 0.6,
  hold: 0.5,
};

const DEFAULT_FIRE: NonNullable<IRifleStage["fireRifle"]> = {
  goal: AIM_GOAL,
  recoil: buttGoal(1.42, -8),
  yaw: -25,
  press: 0.12,
  rise: 0.08,
  recover: 0.25,
  hold: 0.4,
};

const DEFAULT_MISFIRE: NonNullable<IRifleStage["misfireRifle"]> = {
  goal: AIM_GOAL,
  yaw: -25,
  press: 0.12,
  hold: 0.4,
  misfire: { goal: buttGoal(1.38, 4), recover: 0.36 },
};

const RIFLE_LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/rifleFeatures.ts",
  line: 345,
  column: 7,
};

const DEFAULT_RIFLE_MODEL: IAutoMovieModelDeclaration = AutoMovieArchetypeStagePercussionRifle.create({
  location: RIFLE_LOCATION,
  id: "rifle",
});

/** Metres between the two soldiers' places along the line. */
const FILE = 1;

/** Film second of the word `present`. */
const PRESENT = 4;

/** Film second of the word `fire`. */
const FIRE = 6;
