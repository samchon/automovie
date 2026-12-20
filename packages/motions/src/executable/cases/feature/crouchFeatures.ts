import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanKneel,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A crouch reaches the knee flexion of its depth at its lowest, and a kneel
 * rests its shank on the floor under the hip at the knee's contact.
 */
export function crouchFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["partial", "full"] as const).map(crouch),
    ...(["one", "both", "sitBack"] as const).map(kneel),
  ];
}

/** A crouch from quiet standing. */
function crouch(depth: IAutoMovieMotionHumanCrouch.IParams["depth"]): IMotionFeatureCase {
  const lowest: IMotionFeatureCase.Span = { type: "at", instants: ["lowest"] };
  return {
    name: `crouch-${depth}`,
    location: { file: "packages/motions/src/executable/cases/feature/crouchFeatures.ts", line: 28, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "crouch",
      location: { file: "packages/motions/src/executable/cases/feature/crouchFeatures.ts", line: 32, column: 7 },
      ...AutoMovieMotionHumanEveryday.crouch({ depth } satisfies IAutoMovieMotionHumanCrouch.IParams),
    }),
    promises: [
      { type: "order", instants: ["descend", "lowest", "ascend"] },
      ...(["leftLowerLeg", "rightLowerLeg"] as const).map(
        (bone): IMotionFeaturePromise => ({
          type: "bend",
          bone,
          axis: "flexion",
          during: lowest,
          // Hemmerich et al. 2006 and Acker et al. 2011: a full squat reaches
          // the high-flexion band of the knee.
          ...(depth === "full" ? HIGH_FLEXION : { maximum: HIGH_FLEXION.minimum }),
        }),
      ),
    ],
  };
}

/** A kneel with the right knee. */
function kneel(kind: IAutoMovieMotionHumanKneel.IParams["kind"]): IMotionFeatureCase {
  const contact: IMotionFeatureCase.Span = {
    type: "at",
    instants: ["kneeContact"],
  };
  return {
    name: `kneel-${kind}`,
    location: { file: "packages/motions/src/executable/cases/feature/crouchFeatures.ts", line: 60, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "kneel",
      location: { file: "packages/motions/src/executable/cases/feature/crouchFeatures.ts", line: 64, column: 7 },
      ...AutoMovieMotionHumanEveryday.kneel({ kind, knee: "right" } satisfies IAutoMovieMotionHumanKneel.IParams),
    }),
    promises: [
      {
        type: "order",
        instants: ["stepBack", "kneeContact", "settled"],
      },
      {
        type: "height",
        bones: ["rightLowerLeg"],
        during: contact,
        minimum: -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "meet",
        a: { type: "joint", bone: "rightLowerLeg" },
        b: { type: "joint", bone: "rightUpperLeg" },
        during: contact,
        on: "floor",
      },
      ...(kind === "sitBack"
        ? [
            {
              type: "bend",
              bone: "rightLowerLeg",
              axis: "flexion",
              during: { type: "at", instants: ["seatOnHeels"] },
              ...HIGH_FLEXION,
            } satisfies IMotionFeaturePromise,
          ]
        : []),
    ],
  };
}

/** The knee's high-flexion band in degrees (Hemmerich et al. 2006). */
const HIGH_FLEXION = { minimum: 140, maximum: 157 } as const;
