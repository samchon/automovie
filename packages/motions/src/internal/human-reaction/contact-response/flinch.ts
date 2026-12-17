import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlinch,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import type { ContactResponsePhase } from "./ContactResponsePhase";
import { DUCK } from "./flinch/DUCK";
import { FLINCH } from "./flinch/FLINCH";
import { LEAN } from "./flinch/LEAN";
import { RETURN } from "./flinch/RETURN";
import { RISE } from "./flinch/RISE";
import { SHIFT } from "./flinch/SHIFT";
import { declareFlinchCover } from "./flinch/declareFlinchCover";

/** Lean, shift and duck away from the threat, the free fists before the face. */
export function flinch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams>,
): ReturnType<typeof FLINCH> {
  const { target, manner }: IAutoMovieMotionHumanFlinch.IParams = context.params;
  const intensity: number = context.params.intensity ?? manner?.intensity ?? 1;
  const window: {
    start: "start";
    end: "end";
    rise: { start: "start"; end: ContactResponsePhase };
    fall: { start: ContactResponsePhase; end: "end" };
  } = {
    start: "start",
    end: "end",
    rise: { start: "start", end: "stroke" },
    fall: { start: "relax", end: "end" },
  };
  return FLINCH(context, {
    timing: {
      manner,
      phases: [
        {
          name: "strokeStart",
          length: { type: "range", range: RISE },
          fixed: true,
        },
        { name: "stroke", length: 0 },
        { name: "relax", length: { type: "range", range: RETURN } },
      ],
    },
    operands: [
      {
        type: "trunkLean",
        props: {
          ...window,
          toward:
            target === undefined
              ? { type: "heading", azimuth: 180 }
              : {
                  type: "target",
                  target: AutoMovieMotionHumanFrame.of({ target }),
                  away: true,
                },
          angle: { type: "range", range: LEAN, share: intensity },
          share: "hips",
          shift: { shares: { stature: intensity }, factor: SHIFT },
        },
      },
      {
        type: "add",
        props: {
          ...window,
          angles: {
            neck: [
              {
                type: "jointRange",
                share: { type: "range", range: DUCK, share: intensity },
              },
              0,
              0,
            ],
          },
        },
      },
    ],
    groups: [[declareFlinchCover("left"), declareFlinchCover("right")]],
  });
}
