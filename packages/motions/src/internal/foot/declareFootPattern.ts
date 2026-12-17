import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/**
 * Lay a footprint pattern out as footfalls beside the entered footprints.
 *
 * A foot that trails the other and steps forward rolls over its ball first.
 */
export function declareFootPattern<Instant extends string>(
  props: IAutoMovieMotionHumanFoot.IPattern<Instant>,
): Pick<IAutoMovieMotionHumanBase.IFootwork<Instant>, "steps" | "lift"> {
  const follow: AutoMovieHumanSide = props.lead === "right" ? "left" : "right";
  const ahead: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  return {
    steps: props.windows.map(
      (window, index): IAutoMovieMotionHumanBase.IFootfall<Instant> => {
        const [leads, lateral, forward]: IAutoMovieMotionHumanFoot.IPatternStep =
          props.pattern[index % props.pattern.length]!;
        const side: AutoMovieHumanSide = leads ? props.lead : follow;
        const other: AutoMovieHumanSide = leads ? follow : props.lead;
        const trailing: boolean =
          ahead[side] < ahead[other] && ahead[side] < forward;
        ahead[side] = forward;
        return {
          ...window,
          side,
          point: "sole",
          kept: true,
          target: {
            type: "proportional",
            of: {
              type: "site",
              site: side === "left" ? "soleLeft" : "soleRight",
            },
            axes: "heading",
            x: {
              shares: {
                shoulderHalfWidth: (props.lead === "right" ? 2 : -2) * lateral,
              },
            },
            z: { shares: { shoulderHalfWidth: 2 * forward } },
          },
          forefoot: trailing,
        };
      },
    ),
    lift: { stature: props.clearance },
  };
}
