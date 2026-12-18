import type {
  IAutoMovieMotionHumanPhasesGripWidth,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesTravel,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import type { OperatePhase } from "./OperatePhase";

/**
 * Name the reach, work and return phases without supplying an unmeasured pace.
 */
export function declareHumanOperateClock(props: {
  /** The distance to the part. */
  reach: IAutoMovieMotionHumanPhasesTravel;

  /** The grip width to approach, or zero for a point contact. */
  target: number | IAutoMovieMotionHumanPhasesGripWidth;

  /** Whether the hand must close on the part before driving it. */
  grip: boolean;

  /** How long the work takes. */
  stroke: IAutoMovieMotionHumanPhases.Length;

  /** The performer's manner. */
  manner: IAutoMovieMotionManner | undefined;
}): IAutoMovieMotionHumanPhases.ISequence<
  OperatePhase,
  "ready" | "strokeEnd" | "stroke"
> {
  return {
    phases: [
      {
        name: "reach",
        length: { type: "aimed", reach: props.reach, target: props.target },
        event: false,
      },
      ...(props.grip
        ? [
            {
              name: "ready" as const,
              length: { type: "default" as const, key: "grip.closure" as const },
              still: true,
            },
          ]
        : []),
      { name: "strokeStart", length: props.stroke },
      {
        name: "relax",
        length: { type: "aimed", reach: props.reach, target: props.target },
      },
    ],
    names: {
      ...(props.grip ? {} : { strokeStart: ["ready"] as const }),
      relax: ["strokeEnd", "stroke"],
    },
    ...(props.manner === undefined ? {} : { manner: props.manner }),
  };
}
