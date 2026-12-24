import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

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
    ...(["partial", "full"] as const).map((depth) => crouch(depth, stage.crouch?.[depth] ?? DEFAULT_CROUCH[depth])),
    ...(["one", "both", "sitBack"] as const).map((kind) => kneel(kind, stage.kneel?.[kind] ?? DEFAULT_KNEEL[kind])),
  ];
}

/** A crouch from quiet standing. */
function crouch(
  depth: CrouchKind,
  params: Parameters<typeof AutoMovieMotionHumanEveryday.crouch>[0],
): IMotionFeatureCase {
  const lowest: IMotionFeatureCase.Span = { type: "at", instants: ["lowest"] };
  return {
    name: `crouch-${depth}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "crouch",
      location: here(),
      ...AutoMovieMotionHumanEveryday.crouch(params),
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
      // Each palm bears on its own thigh while the body is lowest.
      ...(["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
        { type: "contact", part: `${side}Hand`, open: true, during: { type: "between", from: "lowest", to: "ascend" } },
        {
          type: "apart", a: { type: "region", region: sided("palm", side) }, b: { type: "region", region: sided("thighFront", side) },
          per: { measures: ["thigh"] }, maximum: 0.35, during: lowest,
        },
      ]),
    ],
  };
}

/** A kneel with the right knee. */
function kneel(
  kind: KneelKind,
  params: Omit<Parameters<typeof AutoMovieMotionHumanEveryday.kneel>[0], "kind" | "knee">,
): IMotionFeatureCase {
  const contact: IMotionFeatureCase.Span = {
    type: "at",
    instants: ["kneeContact"],
  };
  return {
    name: `kneel-${kind}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "kneel",
      location: here(),
      ...AutoMovieMotionHumanEveryday.kneel({
        ...params,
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
              during: { type: "at", instants: ["settled"] },
              ...HIGH_FLEXION,
            } satisfies IMotionFeaturePromise,
          ]
        : []),
    ],
  };
}

/** The knee's high-flexion band in degrees (Hemmerich et al. 2006). */
const HIGH_FLEXION = { minimum: 140, maximum: 157 } as const;

const DEFAULT_CROUCH: Readonly<
  Record<CrouchKind, Parameters<typeof AutoMovieMotionHumanEveryday.crouch>[0]>
> = {
  partial: { depth: { type: "knee", degrees: 75 }, pitch: 30, descend: 0.5, hold: 0.4, ascend: 0.5 },
  full: { depth: { type: "knee", degrees: 145 }, pitch: 25, descend: 0.7, hold: 0.5, ascend: 0.7 },
};

const DEFAULT_KNEEL: Readonly<
  Record<KneelKind, Omit<Parameters<typeof AutoMovieMotionHumanEveryday.kneel>[0], "kind" | "knee">>
> = {
  one: { step: 0.4, lower: 0.5, settle: 0.3, hands: 0.5, hold: 0.6, rise: false, posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} } },
  both: { step: 0.4, lower: 0.5, settle: 0.3, hands: 0.5, hold: 0.6, rise: false, posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} } },
  sitBack: {
    step: 0.4,
    lower: 0.5,
    settle: 0.3,
    hands: 0.5,
    hold: 0.6,
    rise: false,
    posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: { leftLowerLeg: { flexion: 145 }, rightLowerLeg: { flexion: 145 } } },
  },
};
