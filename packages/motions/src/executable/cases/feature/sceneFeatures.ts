import { AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanScene,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanScene } from "../../../templates/scene/AutoMovieMotionHumanScene";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A listener answers a speaker with the response the scene asked for, and a
 * look back from planted feet reaches its target without moving them.
 */
export function sceneFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "scene-respond-look",
      performers: [LISTENER, SPEAKER],
      composition: addressed({ type: "look" }),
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
      performers: [LISTENER, SPEAKER],
      composition: addressed({ type: "still", hold: 1 }),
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
      // The mug is set down 0.4 m to the side and the hand lets it go.
      name: "scene-clear-mug",
      performers: [LISTENER],
      props: [
        AutoMovieMotionHumanObject.prop(
          "cup",
          requireArchetypeFixture(
            AutoMovieArchetypePourVessel.create({ kind: "cup", id: "cup" }),
          ),
          { at: TAKEN, yaw: 0 },
        ),
      ],
      composition: AutoMovieMotionHumanScene.clearMug(
        AutoMovieMotionHumanChain.subject("a"),
        {
          mug: "cup",
          handle: "handle",
          deposit: { type: "mark", to: { ...TAKEN, x: TAKEN.x - 0.2 } },
        },
      ).node,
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
      performers: [LISTENER],
      cues: { noise: [{ name: "call", time: 0.75 }] },
      composition: AutoMovieMotionHumanScene.lookBack(
        standing("a", "wait", 0.5),
        {
          type: "planted",
          target: { kind: "point", at: BEHIND, frame: "world" },
          cue: "signal",
          hold: 1,
        },
        { of: "noise", event: "call" },
      ).node,
      promises: [
        ...facing({ type: "world", point: BEHIND }, answered("look")),
        ...planted(answered("look")),
      ],
    },
  ];
}

/** Where the mug stands before the body, world metres. */
const TAKEN: IAutoMovieVector3 = { x: -0.1, y: 0.9, z: 0.35 };

/** The speaker talks and the listener answers it. */
function addressed(
  response: IAutoMovieMotionHumanScene.IAddressResponse,
): IMotionFeatureCase["composition"] {
  return {
    type: "parallel",
    parts: [
      standing("b", "line", 3, "line").node,
      AutoMovieMotionHumanScene.respond(standing("a", "wait", 0.5), {
        speaker: "b",
        cue: { of: "line", offset: 0.5 },
        response,
      }).node,
    ],
  };
}

/** A person standing quietly for a while. */
function standing(
  subject: string,
  name: string,
  hold: number,
  anchor?: string,
): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject(subject).play({
    name,
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold },
    ...(anchor === undefined ? {} : { anchor }),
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
