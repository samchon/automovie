import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A look turns the eyes to the target first and the parts that follow settle
 * after them: a far target that the trunk is recruited for settles later than
 * the eyes arrive, and a cued look reaches its target later than one at once.
 * The performer ends standing, still facing where it began.
 */
export function gazeFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["eyes", "head", "trunk"] as const).map(
      (recruit): IMotionFeatureCase => ({
        name: `gaze-look-${recruit}-far`,
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "look",
          template: AutoMovieMotionHumanEveryday.look,
          params: { target: from(FAR), recruit, duration: 2 },
        }).node,
        promises: [
          { type: "order", instants: ["gazeOn", "settled"] },
          // A recruited part turns after the eyes have arrived.
          ...(recruit === "eyes"
            ? []
            : [
                {
                  type: "last",
                  from: "gazeOn",
                  to: "settled",
                  minimum: AutoMovieCoreFilmTolerance.REFINEMENT,
                } satisfies IMotionFeaturePromise,
              ]),
          { type: "end", base: "standing" },
        ],
      }),
    ),
    ...(["seen", "signal"] as const).map(
      (cue): IMotionFeatureCase => ({
        name: `gaze-look-cued-${cue}`,
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "look",
          template: AutoMovieMotionHumanEveryday.look,
          params: { target: from(FAR), recruit: "trunk", cue, duration: 2 },
        }).node,
        promises: [
          { type: "order", instants: [START, "gazeOn", "settled", END] },
          // The cue's reaction time passes before the eyes move.
          {
            type: "last",
            from: START,
            to: "gazeOn",
            minimum: AutoMovieCoreFilmTolerance.REFINEMENT,
          },
          { type: "end", base: "standing" },
        ],
      }),
    ),
    ...(["novice", "elite"] as const).map(
      (level): IMotionFeatureCase => ({
        name: `gaze-quiet-eye-${level}`,
        performers: [
          {
            subject: "a",
            body: "m-average",
            proficiency: { type: "level", level },
          },
        ],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "aimed",
          template: aimed,
          params: {},
        }).node,
        promises: [
          // The eyes are on the target before the aimed movement opens and
          // stay on it past the decisive instant; nothing moves before the act.
          {
            type: "order",
            instants: [START, "gazeOn", "approach", "contact", END],
          },
          {
            type: "last",
            from: "gazeOn",
            to: "approach",
            minimum: AutoMovieCoreFilmTolerance.REFINEMENT,
          },
        ],
      }),
    ),
  ];
}

/** An aimed movement's act: a wait, an approach, its decisive contact, a release. */
function aimed(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  return AutoMovieMotionHumanAuthoring.prepareResult<
    "delay" | "approach" | "contact" | "release"
  >(
    context,
    {
    type: "human",
    timing: {
      type: "sequence",
      props: {
        phases: [
          { name: "delay", length: 1.5, event: false },
          { name: "approach", length: 0.8 },
          { name: "contact", length: 0.3 },
          { name: "release", length: 0.4 },
        ],
      },
    },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "lookAt", index: 0 }],
    policy: { decisive: "contact" },
    },
    {
      operands: [
        AutoMovieMotionHumanLook.at({
          start: "approach",
          end: "end",
          target: {
            type: "world",
            transform: { position: NEAR, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
          recruit: "eyes",
          quiet: { opens: "approach", decisive: "contact" },
        }),
      ],
    },
  );
}

/** A target as the point a look is turned to. */
function from(at: IAutoMovieVector3): IAutoMovieMotionTarget {
  return { kind: "point", at, frame: "world" };
}

/** A point at eye height 3 m away, 120 degrees to the left of the facing. */
const FAR: IAutoMovieVector3 = {
  x: 3 * Math.sin((120 * Math.PI) / 180),
  y: 1.6,
  z: 3 * Math.cos((120 * Math.PI) / 180),
};

/** A point 3 m ahead, 30 degrees to the left, at eye height. */
const NEAR: IAutoMovieVector3 = {
  x: 3 * Math.sin((30 * Math.PI) / 180),
  y: 1.6,
  z: 3 * Math.cos((30 * Math.PI) / 180),
};

const START: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
const END: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
