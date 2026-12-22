import { AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanScene } from "../../../templates/scene/AutoMovieMotionHumanScene";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface ISceneStage {
  cup?: IAutoMovieModelDeclaration;
  lift?: number;
  look?: Pick<AutoMovieMotionHumanEveryday.ILook, "rise" | "hold" | "fall">;
}

/**
 * A listener answers a speaker with the response the scene asked for, and a
 * look back from planted feet reaches its target without moving them.
 */
export function sceneFeatures(stage: ISceneStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "scene-respond-look",
      location: { file: "packages/motions/src/executable/cases/feature/sceneFeatures.ts", line: 31, column: 7 },
      performers: [LISTENER, SPEAKER],
      get composition() {
        const gaze = stage.look ?? DEFAULT_LOOK;
        return addressed({ response: "look", gaze });
      },
      promises: [
        ...facing(
          { type: "region", subject: "b", region: "noseBridge" },
          answered("look"),
        ),
        ...planted(answered("look")),
      ],
    },
    {
      name: "scene-respond-still",
      location: { file: "packages/motions/src/executable/cases/feature/sceneFeatures.ts", line: 44, column: 7 },
      performers: [LISTENER, SPEAKER],
      composition: addressed({ response: "still", hold: 1 }),
      promises: [
        {
          type: "travel",
          point: { type: "joint", bone: "head" },
          from: { type: "film", bound: "start" },
          to: answered("stand"),
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        ...planted(answered("stand")),
      ],
    },
    {
      // The mug is set down 0.2 m to the side and the hand lets it go.
      name: "scene-clear-mug",
      location: { file: "packages/motions/src/executable/cases/feature/sceneFeatures.ts", line: 62, column: 7 },
      performers: [LISTENER],
      get props() {
        return [
          AutoMovieMotionHumanObject.prop({
            id: "cup",
            location: { file: "packages/motions/src/executable/cases/feature/sceneFeatures.ts", line: 68, column: 13 },
            subject: stage.cup ?? defaultCup(),
            frame: { position: TAKEN, rotation: IDENTITY },
          }),
        ];
      },
      get composition() {
        return AutoMovieMotionHumanScene.clearMug(
          AutoMovieMotionHumanChain.subject("a"),
          {
            location: { file: "packages/motions/src/executable/cases/feature/sceneFeatures.ts", line: 76, column: 11 },
            mug: "cup",
            handle: "handle",
            hand: "right",
            lift: stage.lift ?? 0.08,
            deposit: { type: "mark", to: { ...TAKEN, x: TAKEN.x - 0.2 } },
            pickUp: { reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35 },
            putDown: { carry: 0.45, placed: 0.12, release: 0.35, releaseSeconds: 0.15, setback: 0.08, retreat: 0.08 },
          },
        );
      },
      promises: [
        {
          type: "travel",
          point: { type: "site", prop: "cup", site: "handle" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "distance",
          minimum: 0.2 - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          maximum: 0.2 + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "cup",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
    {
      name: "scene-look-back-planted",
      location: { file: "packages/motions/src/executable/cases/feature/sceneFeatures.ts", line: 104, column: 7 },
      performers: [LISTENER],
      cues: { noise: [{ name: "call", time: 0.75 }] },
      get composition() {
        const timing = stage.look ?? DEFAULT_LOOK;
        return AutoMovieMotionHumanScene.lookBack(
          standing("a", "wait", 0.5),
          {
            location: { file: "packages/motions/src/executable/cases/feature/sceneFeatures.ts", line: 111, column: 11 },
            type: "planted",
            gaze: {
              ...timing,
              target: { type: "world", transform: { position: BEHIND, rotation: IDENTITY } },
              cue: "signal",
            },
          },
          { type: "cue", track: "noise", event: "call", index: 0 },
        );
      },
      promises: [
        ...facing({ type: "world", point: BEHIND }, answered("look")),
        ...planted(answered("look")),
      ],
    },
  ];
}

function defaultCup(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypePourVessel.create(
    { location: { file: "packages/motions/src/executable/cases/feature/sceneFeatures.ts", line: 138, column: 5 }, kind: "cup", id: "cup" },
    1,
  );
}

const DEFAULT_LOOK: NonNullable<ISceneStage["look"]> = {
  rise: 0.35,
  hold: 0.6,
  fall: 0.35,
};

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Where the mug stands before the body, world metres. */
const TAKEN: IAutoMovieVector3 = { x: -0.1, y: 0.9, z: 0.35 };

/** The speaker talks and the listener answers it. */
function addressed(
  address:
    | { response: "still"; hold: number }
    | { response: "look"; gaze: Omit<AutoMovieMotionHumanEveryday.ILook, "target"> },
): IMotionFeatureCase["composition"] {
  return [
    standing("b", "line", 3),
    AutoMovieMotionHumanScene.respond(standing("a", "wait", 0.5), {
      location: { file: "packages/motions/src/executable/cases/feature/sceneFeatures.ts", line: 137, column: 7 },
      speaker: "b",
      cue: { type: "instant", performer: "b", anchor: "line", calls: [], iterations: [], name: "start", offset: 0.5 },
      ...address,
    }),
  ];
}

/** A person standing quietly for a while. */
function standing(
  subject: string,
  name: string,
  hold: number,
): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject).play({
    id: name,
    location: { file: "packages/motions/src/executable/cases/feature/sceneFeatures.ts", line: 151, column: 5 },
    ...AutoMovieMotionHumanEveryday.stand({ hold }),
  });
}

/** When the listener's answering action has settled. */
function answered(action: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action, event: "settled" };
}

/** The listener's eyes face a point at an instant. */
function facing(
  at: IMotionFeaturePoint,
  instant: IMotionFeatureCase.Instant,
): IMotionFeaturePromise[] {
  return (["leftEye", "rightEye"] as const).map(
    (bone): IMotionFeaturePromise => ({
      type: "aim",
      bone,
      at,
      during: { type: "at", instants: [instant] },
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
    }),
  );
}

/** The listener's feet stay planted at an instant. */
function planted(instant: IMotionFeatureCase.Instant): IMotionFeaturePromise[] {
  return (["leftFoot", "rightFoot"] as const).map(
    (part): IMotionFeaturePromise => ({
      type: "contact",
      part,
      kind: "plant",
      open: true,
      during: { type: "at", instants: [instant] },
    }),
  );
}

/** The listener. */
const LISTENER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

/** The speaker, ahead and to the listener's left, facing back. */
const SPEAKER: IMotionFeatureCase.IPerformer = {
  subject: "b",
  body: "m-average",
  at: { x: 0.8, y: 0, z: 1.5 },
  yaw: 180,
};

/** A point behind the listener's right shoulder at eye height. */
const BEHIND: IAutoMovieVector3 = { x: -1.5, y: 1.6, z: -1 };
