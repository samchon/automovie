import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFoot, IAutoMovieMotionHumanBase, AutoMovieHumanSide, IAutoMovieQuaternion } from "@automovie/interface";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";

import type { IFootPatternFrame } from "./IFootPatternFrame";
import { footprintFrame } from "./footprintFrame";
import type { IFootPatternStep } from "./IFootPatternStep";

/**
 * Prepare a repeated floor pattern at the displayed entry foot positions.
 */
export function footPattern<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFoot.IPattern<Instant>,
): Pick<IAutoMovieMotionHumanBase.IFootwork<Instant>, "steps" | "lift"> {
  const width: number = 2 * context.body.measure.shoulderHalfWidth;
  const across: number = props.lead === "right" ? width : -width;
  const follow: AutoMovieHumanSide = props.lead === "right"
    ? "left"
    : "right";
  const heading: IAutoMovieQuaternion = humanPostureHeading({
    yaw: context.entry.posture.yaw,
    pitch: 0,
    roll: 0,
  });
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    heading,
  );
  const used: readonly IAutoMovieMotionHumanFoot.IPatternStep[] = props.pattern.slice(
    0,
    props.windows.length,
  );
  const leading: IFootPatternFrame | undefined = used.some(([lead]) => lead)
    ? footprintFrame(context, props.lead, heading, inverse)
    : undefined;
  const following: IFootPatternFrame | undefined = used.some(
    ([lead]) => !lead,
  )
    ? footprintFrame(context, follow, heading, inverse)
    : undefined;
  const cycle: readonly IFootPatternStep[] = used.map(
    ([lead, lateral, forward]): IFootPatternStep => {
      const frame: IFootPatternFrame = (lead ? leading : following)!;
      return {
        side: lead ? props.lead : follow,
        target: {
          type: "offset",
          of: frame.target,
          transform: {
            position: { x: lateral * across, y: 0, z: forward * width },
            rotation: frame.relativeRotation,
          },
        },
      };
    },
  );
  const steps: IAutoMovieMotionHumanBase.IFootfall<Instant>[] = props.windows.map(
    (window: IAutoMovieMotionHumanFoot.IPatternWindow<Instant>, index: number): IAutoMovieMotionHumanBase.IFootfall<Instant> => ({
      ...window,
      ...cycle[index % cycle.length]!,
    }),
  );
  return { steps, lift: props.clearance * context.body.measure.stature };
}
