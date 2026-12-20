import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { need } from "./need";

type CrouchKind = "partial" | "full";
type KneelKind = "one" | "both" | "sitBack";

interface ICrouchStage {
  crouch?: Partial<Record<CrouchKind, Parameters<typeof AutoMovieMotionHumanEveryday.crouch>[0]>>;
  kneel?: Partial<Record<KneelKind, Omit<Parameters<typeof AutoMovieMotionHumanEveryday.kneel>[0], "kind" | "knee">>>;
}

/**
 * A crouch reaches the knee flexion of its depth at its lowest, and a kneel
 * rests its shank on the floor under the hip at the knee's contact.
 */
export function crouchFeatures(stage: ICrouchStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...(["partial", "full"] as const).map((depth) => crouch(depth, stage.crouch?.[depth])),
    ...(["one", "both", "sitBack"] as const).map((kind) => kneel(kind, stage.kneel?.[kind])),
  ];
}

/** A crouch from quiet standing. */
function crouch(
  depth: CrouchKind,
  params?: Parameters<typeof AutoMovieMotionHumanEveryday.crouch>[0],
): IMotionFeatureCase {
  const lowest: IMotionFeatureCase.Span = { type: "at", instants: ["lowest"] };
  return {
    name: `crouch-${depth}`,
    location: { file: "packages/motions/src/executable/cases/feature/crouchFeatures.ts", line: 28, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "crouch",
      location: { file: "packages/motions/src/executable/cases/feature/crouchFeatures.ts", line: 32, column: 7 },
      ...AutoMovieMotionHumanEveryday.crouch(
        need(params, `crouch-${depth} needs authored depth, pitch, descend, hold and ascend parameters.`),
      ),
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
function kneel(
  kind: KneelKind,
  params?: Omit<Parameters<typeof AutoMovieMotionHumanEveryday.kneel>[0], "kind" | "knee">,
): IMotionFeatureCase {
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
      ...AutoMovieMotionHumanEveryday.kneel({
        ...need(params, `kneel-${kind} needs authored step, lower, settle, hold, rise and posture parameters.`),
        kind,
        knee: "right",
      }),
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
