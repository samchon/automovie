import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * The A-skip: each repetition drives, loads, takes off, lands and absorbs in
 * that order, the driven knee stands at the angles asked at takeoff, and the
 * driven side alternates from the lead.
 */
export function conditioningFeatures(): readonly IMotionFeatureCase[] {
  return (["left", "right"] as const).map(
    (lead): IMotionFeatureCase => {
      const other: AutoMovieHumanSide = lead === "left" ? "right" : "left";
      return {
        name: `conditioning-a-skip-${lead}`,
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "skip",
          location: here(),
          ...AutoMovieMotionHumanWorkout.aSkip({
            pairs: 1,
            lead,
            timing: TIMING,
            dip: 30,
            knee: KNEE,
            arms: [45, 20, 90],
          }),
        }),
        promises: [
          {
            type: "order",
            instants: [lead, other].flatMap((side) =>
              ["drive", "loaded", "takeoff", "landed", "absorbed"].map((event) =>
                at(event, side),
              ),
            ),
          },
          ...driven(lead),
          ...driven(other),
          { type: "end", base: "standing" },
        ],
      };
    },
  );
}

/** The driven side's thigh and knee stand at the asked flexions at takeoff. */
function driven(
  side: AutoMovieHumanSide,
): IMotionFeaturePromise[] {
  const angle: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const middle: IMotionFeatureCase.IShare = { type: "share", from: at("takeoff", side), to: at("landed", side), share: 0.5 };
  const flight: readonly IMotionFeaturePromise[] = [
    // The spring takes both feet off the floor, with the hips over their lowest point.
    { type: "height", bones: ["leftFoot", "rightFoot"], during: { type: "at", instants: [middle] }, minimum: 0 },
    {
      type: "travel", measure: "height", point: { type: "joint", bone: "hips" },
      from: at("loaded", side), to: middle, minimum: 0.02,
    },
    // It lands on the leg that sprang, the knee still up on the other side.
    { type: "contact", part: `${other}Foot`, kind: "plant", open: true, during: { type: "at", instants: [at("landed", side)] } },
    { type: "height", bones: [`${side}Foot`], during: { type: "at", instants: [at("landed", side)] }, minimum: 0.1 },
    // The arm of the other side swings ahead with the knee.
    {
      type: "past", point: { type: "region", region: sided("palm", other) }, of: { type: "region", region: sided("palm", side) },
      along: { x: 0, y: 0, z: 1 }, during: { type: "at", instants: [at("takeoff", side)] }, minimum: 0.2,
    },
  ];
  return [...flight, ...(
    [
      [`${side}UpperLeg`, KNEE[0]],
      [`${side}LowerLeg`, KNEE[1]],
    ] as const
  ).map(
    ([bone, degrees]): IMotionFeaturePromise => ({
      type: "bend",
      bone,
      axis: "flexion",
      minimum: degrees - angle,
      maximum: degrees + angle,
      during: { type: "at", instants: [at("takeoff", side)] },
    }),
  )];
}

/** An event of the skip. */
function at(event: string, side: AutoMovieHumanSide): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: `${event}${side === "left" ? "Left" : "Right"}1`, action: "skip" };
}

/** The driven hip and knee flexions the case asks for, degrees. */
const KNEE = [80, 90] as const;

/** Seconds the case asks of each part of a repetition. */
const TIMING = {
  drive: 0.25,
  push: 0.13,
  flight: 0.19,
  absorb: 0.13,
  return: 0.2,
} as const;
