import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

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
        location: { file: "packages/motions/src/executable/cases/feature/conditioningFeatures.ts", line: 20, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "skip",
          location: { file: "packages/motions/src/executable/cases/feature/conditioningFeatures.ts", line: 24, column: 11 },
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
  return (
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
  );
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
