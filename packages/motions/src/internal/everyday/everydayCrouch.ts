import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanPartBearingBear,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { WALK_ROOT_REFERENCE_HIP } from "../locomotion/WALK_ROOT_REFERENCE_HIP";
import { CROUCH_DESCENT } from "./CROUCH_DESCENT";
import { CROUCH_INCLINE } from "./CROUCH_INCLINE";
import { CROUCH_KNEE } from "./CROUCH_KNEE";
import { EVERYDAY_CROUCH } from "./EVERYDAY_CROUCH";
import { declareEverydayBalance } from "./declareEverydayBalance";

/**
 * Sink over the planted feet with the palms on the thighs, hold and stand again.
 *
 * The trunk inclines deepest at the lowest pose (Kasahara et al. 2024), so an
 * asked balance turns the trunk while that pose holds.
 */
export function everydayCrouch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrouch.IParams>,
): ReturnType<typeof EVERYDAY_CROUCH> {
  const {
    depth = "partial",
    heels,
    hold,
    manner,
    balance,
  }: IAutoMovieMotionHumanCrouch.IParams = context.params;
  const travel: IAutoMovieMotionHumanPhases.Length = {
    type: "scaled",
    duration: CROUCH_DESCENT[depth],
    by: "hipHeight",
    reference: WALK_ROOT_REFERENCE_HIP,
  };
  return EVERYDAY_CROUCH(context, {
    timing: {
      phases: [
        { name: "descend", length: travel },
        { name: "lowest", length: hold ?? 1, still: true },
        { name: "ascend", length: travel },
      ],
      ...(manner === undefined ? {} : { manner }),
    },
    operands: [{ type: "stand", props: {} }],
    groups: [
      [
        {
          type: "trunkCrouch",
          props: {
            start: "descend",
            end: "end",
            rise: { start: "descend", end: "lowest" },
            fall: { start: "ascend", end: "end" },
            depth: {
              type: "knee",
              degrees: CROUCH_KNEE[depth],
              heels: heels ?? (depth === "full" ? "up" : "flat"),
            },
            pitch: CROUCH_INCLINE[depth],
          },
        },
        ...declareEverydayBalance(balance, {
          by: "trunk",
          start: "lowest",
          end: "ascend",
        }),
        ...(["left", "right"] as const).map(
          (
            side: AutoMovieHumanSide,
          ): IAutoMovieMotionHumanPartBearingBear<"lowest" | "ascend"> => ({
            type: "bearingBear",
            props: {
              effector: { type: "hand", side, surface: "palm" },
              target: { type: "place", name: "aboveKnee", side },
              start: "lowest",
              end: "ascend",
            },
          }),
        ),
      ],
    ],
  });
}
