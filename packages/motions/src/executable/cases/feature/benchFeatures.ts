import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMat } from "../../../templates/activity/exercise/AutoMovieMotionHumanMat";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A hip thrust rests the upper back on the bench, lifts the hips in every
 * repetition with both feet planted and ends standing.
 */
export function benchFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "bench-hip-thrust",
      performers: [{ subject: "a", body: "m-average" }],
      props: [bench()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "thrusts",
        template: AutoMovieMotionHumanMat.hipThrust,
        params: {
          on: { kind: "prop", subject: "bench", point: "edge" },
          count: 2,
          enter: 2,
          rise: 1,
          lower: 1,
          recover: 2,
          loweredAngle: 30,
        },
      }).node,
      promises: [
        {
          type: "order",
          instants: ["benchOn", "thrust1", "thrust2", "stood"],
        },
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: "benchOn",
          to: "thrust1",
          measure: "height",
          minimum: AutoMovieCoreFilmTolerance.REFINEMENT,
        },
        ...(["back", "leftFoot", "rightFoot"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: true,
            during: { type: "at", instants: ["thrust1", "thrust2"] },
          }),
        ),
        { type: "end", base: "standing" },
      ],
    },
  ];
}

/** A bench whose level edge stands behind the lifter, 0.42 m up. */
function bench(): IAutoMovieMotionHumanProp {
  return {
    subject: "bench",
    frame: {
      position: { x: 0, y: 0.42, z: -0.45 },
      rotation: AutoMovieCoreQuaternion.identity(),
    },
    points: {
      edge: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
    },
    shapes: [],
    affordances: [
      toolCaseContact(
        "edge",
        "ledge",
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 1, y: 0, z: 0 },
      ),
    ],
  };
}
