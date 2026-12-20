import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanJumping } from "../../../templates/locomotion/walking/AutoMovieMotionHumanJumping";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/** A leap lands on its mark, and both feet leave the floor. */
export function jumpFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "jump-forward",
      location: { file: "packages/motions/src/executable/cases/feature/jumpFeatures.ts", line: 12, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "jump",
        location: { file: "packages/motions/src/executable/cases/feature/jumpFeatures.ts", line: 16, column: 9 },
        ...AutoMovieMotionHumanJumping.jump({ to: MARK }),
      }),
      promises: [
        {
          type: "height",
          bones: ["leftFoot", "leftToes", "rightFoot", "rightToes"],
          during: { type: "at", instants: ["apex"] },
          minimum: 0,
        },
        {
          type: "meet",
          a: { type: "joint", bone: "hips" },
          b: { type: "world", point: MARK },
          during: { type: "at", instants: ["settled"] },
          on: "floor",
          within: 0.02,
        },
      ],
    },
  ];
}

/** Where the leap lands: 0.9 m ahead of the origin. */
const MARK: IAutoMovieVector3 = { x: 0, y: 0, z: 0.9 };
