import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import type { AutoMovieMotionHumanCarrying } from "../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { HANGING_CARRY } from "./HANGING_CARRY";

/** Let the held loads down together and keep them hanging to the end. */
export function prepareHumanHangingCarry(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.IHang>,
): ReturnType<typeof HANGING_CARRY> {
  const { duration }: AutoMovieMotionHumanCarrying.IHang = context.params;
  const loads: readonly ILoad[] = (["left", "right"] as const).flatMap(
    (side: AutoMovieHumanSide): ILoad[] => {
      const prop: string | undefined = context.params[side];
      return prop === undefined
        ? []
        : [{
            side,
            prop,
            effector: { type: "hand", side, surface: "grip" },
            target: { type: "place", name: "hang", side },
          }];
    },
  );
  return HANGING_CARRY(context, {
    timing: {
      phases: [
        {
          name: "settle",
          length: {
            type: "longest",
            of: loads.map((
              { side, effector, target }: ILoad,
            ): IAutoMovieMotionHumanPhases.Length => ({
              type: "transport",
              reach: { type: "effector", limb: `${side}Arm`, side, target, effector },
            })),
          },
          event: false,
        },
        { name: "settled", length: { type: "at", time: duration } },
      ],
    },
    groups: [
      loads.flatMap((
        { side, prop, effector, target }: ILoad,
      ): IAutoMovieMotionHumanOperand<"settle" | "settled" | "start" | "end">[] => [
        {
          type: "reachArm",
          props: {
            side,
            stages: [
              {
                type: "goal",
                goal: {
                  effector,
                  target,
                  // The load pulls the arm straight and swings a little about its place.
                  margin: { type: "share", share: 1 },
                  tolerance: {
                    position: {
                      type: "ball",
                      radius: { shares: { handBreadth: 0.5 } },
                    },
                  },
                },
                start: "settled",
                end: "end",
              },
            ],
            shape: "fist",
            elbow: { type: "preset", preset: "hang" },
            recourse: [],
          },
        },
        {
          type: "custodyCarry",
          props: { prop, sides: [side], start: "start", end: "end" },
        },
      ]),
    ],
  });
}

/** One hand's load and the place it hangs. */
interface ILoad {
  /** The hand. */
  side: AutoMovieHumanSide;

  /** The load it holds. */
  prop: string;

  /** The hand's grip. */
  effector: IAutoMovieMotionHumanEffectorHand;

  /** Where the grip hangs. */
  target: IAutoMovieMotionFrameTarget;
}
