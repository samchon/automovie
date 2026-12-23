import type { IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanJumping } from "../../../templates/locomotion/walking/AutoMovieMotionHumanJumping";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/** A leap lands on its mark, and both feet leave the floor. */
export function jumpFeatures(
  stage?: Pick<AutoMovieMotionHumanJumping.IJump, "apex" | "push" | "foot" | "recover">,
): readonly IMotionFeatureCase[] {
  return [
    {
      name: "jump-forward",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "jump",
          location: here(),
          ...AutoMovieMotionHumanJumping.jump({ ...(stage ?? DEFAULT_JUMP), to: MARK }),
        });
      },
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

const DEFAULT_JUMP: Pick<AutoMovieMotionHumanJumping.IJump, "apex" | "push" | "foot" | "recover"> = {
  foot: "right",
  apex: 0.35,
  push: 0.3,
  recover: 0.4,
};
