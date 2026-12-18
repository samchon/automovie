import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/**
 * Lay a footprint pattern out as footfalls beside the entered footprints.
 *
 * A step that names `forefoot` rolls its foot over the ball first.
 */
export function declareFootPattern<Instant extends string>(
  props: IAutoMovieMotionHumanFoot.IPattern<Instant>,
): Pick<IAutoMovieMotionHumanBase.IFootwork<Instant>, "steps" | "lift"> {
  const follow: AutoMovieHumanSide = props.lead === "right" ? "left" : "right";
  return {
    steps: props.windows.map(
      (window, index): IAutoMovieMotionHumanBase.IFootfall<Instant> => {
        const [leads, lateral, forward, forefoot]: IAutoMovieMotionHumanFoot.IPatternStep =
          props.pattern[index % props.pattern.length]!;
        const side: AutoMovieHumanSide = leads ? props.lead : follow;
        const sole: IAutoMovieMotionFrameTarget = {
          type: "site",
          site: side === "left" ? "soleLeft" : "soleRight",
        };
        return {
          ...window,
          side,
          point: "sole",
          kept: true,
          // Beside the entered sole in the body's heading: a foot site's own
          // +Z runs across the foot.
          target: {
            type: "proportional",
            of: { type: "root" },
            axes: "heading",
            x: {
              from: sole,
              shares: {
                shoulderHalfWidth: (props.lead === "right" ? 2 : -2) * lateral,
              },
            },
            y: { from: sole },
            z: { from: sole, shares: { shoulderHalfWidth: 2 * forward } },
          },
          forefoot,
        };
      },
    ),
    lift: { stature: props.clearance },
  };
}
