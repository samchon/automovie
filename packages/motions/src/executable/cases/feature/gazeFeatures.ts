import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  ];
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

const START: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
const END: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
