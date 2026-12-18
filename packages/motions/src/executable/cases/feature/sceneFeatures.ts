import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanScene,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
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
          "settled",
        ),
        ...planted({ type: "film", bound: "end" }),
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
          to: { type: "film", bound: "end" },
          measure: "distance",
          maximum: AutoMovieCoreFilmTolerance.SITE,
        },
        ...planted({ type: "film", bound: "end" }),
      ],
    },
    {
      name: "scene-look-back-planted",
      performers: [LISTENER],
      composition: AutoMovieMotionHumanScene.lookBack(
        standing("a", "wait", 0.5),
        {
          type: "planted",
          target: { kind: "point", at: BEHIND, frame: "world" },
          hold: 1,
        },
      ).node,
      promises: [
        ...facing({ type: "world", point: BEHIND }, "settled"),
        ...planted("settled"),
      ],
    },
  ];
}

/** The speaker talks and the listener answers it. */
function addressed(
  response: IAutoMovieMotionHumanScene.IAddressResponse,
): IMotionFeatureCase["composition"] {
  return {
    type: "parallel",
    parts: [
      standing("b", "line", 3).node,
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
): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject(subject).play({
    name,
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold },
  });
}

/** The listener's eyes face a point at an instant. */
function facing(
  at: IMotionFeaturePoint,
  instant: string,
): IMotionFeaturePromise[] {
  return (["leftEye", "rightEye"] as const).map(
    (bone): IMotionFeaturePromise => ({
      type: "aim",
      bone,
      at,
      during: { type: "at", instants: [instant] },
      maximum: AutoMovieCoreFilmTolerance.SITE_ATTITUDE,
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
