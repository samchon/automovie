import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBrace,
} from "@automovie/interface";

import { BRACE_SECONDS } from "./BRACE_SECONDS";
import { BRACE_SET } from "./BRACE_SET";
import { EVERYDAY_BRACE } from "./EVERYDAY_BRACE";

/** Set a lowered, staggered stance toward an expected force and hold it. */
export function everydayBrace(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBrace.IParams>,
): ReturnType<typeof EVERYDAY_BRACE> {
  const { kind, hold, target, balance }: IAutoMovieMotionHumanBrace.IParams =
    context.params;
  return EVERYDAY_BRACE(context, {
    timing: {
      phases: [
        { name: "prepare", length: BRACE_SET, fixed: true, event: false },
        { name: "set", length: { type: "at", time: hold ?? BRACE_SECONDS } },
      ],
    },
    operands: [
      {
        type: "brace",
        props: { time: "set", ...(kind === undefined ? {} : { kind }) },
        anticipation: {
          ...(target === undefined ? {} : { target }),
          ...(balance === undefined ? {} : { balance }),
        },
      },
    ],
  });
}
