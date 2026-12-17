import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanExpressive } from "../../templates/expression/expressive/AutoMovieMotionHumanExpressive";
import { EXPRESSIVE_MIME_WALL } from "./EXPRESSIVE_MIME_WALL";

/** Lay a flat palm on the imaginary wall, hold it there and withdraw. */
export function expressiveMimeWall(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.IMimeWall>,
): ReturnType<typeof EXPRESSIVE_MIME_WALL> {
  const {
    side,
    wall,
    approach,
    hold,
    recover,
  }: AutoMovieMotionHumanExpressive.IMimeWall = context.params;
  return EXPRESSIVE_MIME_WALL(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "wallTouched", length: hold, fixed: true },
        { name: "wallReleased", length: recover, fixed: true },
      ],
    },
    operands: [
      {
        type: "reachArm",
        props: {
          side,
          shape: "flat",
          recourse: [],
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side, surface: "palm" },
                target: wall,
                align: "contact",
                freedom: {
                  type: "slab",
                  normal: { x: 0, y: 1, z: 0 },
                  of: wall,
                },
              },
              start: "wallTouched",
              end: "wallReleased",
              touch: true,
            },
          ],
          back: "end",
        },
      },
    ],
  });
}
