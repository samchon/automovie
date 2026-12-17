import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import type { IFootPatternFrame } from "./IFootPatternFrame";
import type { IFootPatternStep } from "./IFootPatternStep";
import { footprintFrame } from "./footprintFrame";

/**
 * Prepare a repeated floor pattern at the displayed entry foot positions.
 */
export function footPattern<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFoot.IPattern<Instant>,
): Pick<IAutoMovieMotionHumanBase.IFootwork<Instant>, "steps" | "lift"> {
  const width: number = 2 * context.body.measure.shoulderHalfWidth;
  const across: number = props.lead === "right" ? width : -width;
  const follow: AutoMovieHumanSide = props.lead === "right" ? "left" : "right";
  const heading: IAutoMovieQuaternion = humanPostureHeading({
    yaw: context.entry.posture.yaw,
    pitch: 0,
    roll: 0,
  });
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    heading,
  );
  const used: readonly IAutoMovieMotionHumanFoot.IPatternStep[] = props.pattern.slice(
    0,
    props.windows.length,
  );
  const leading: IFootPatternFrame | undefined = used.some(([lead]) => lead)
    ? footprintFrame(context, props.lead, heading, inverse)
    : undefined;
  const following: IFootPatternFrame | undefined = used.some(([lead]) => !lead)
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
  const depth: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  const steps: IAutoMovieMotionHumanBase.IFootfall<Instant>[] = props.windows.map(
    (
      window: IAutoMovieMotionHumanFoot.IPatternWindow<Instant>,
      index: number,
    ): IAutoMovieMotionHumanBase.IFootfall<Instant> => {
      const row: number = index % cycle.length;
      const step: IFootPatternStep = cycle[row]!;
      const forward: number = used[row]![2];
      const other: AutoMovieHumanSide = step.side === "left" ? "right" : "left";
      const trailing: boolean = depth[step.side] < depth[other] && depth[step.side] < forward;
      depth[step.side] = forward;
      return { ...window, ...step, ...(trailing ? { forefoot: true } : {}) };
    },
  );
  return { steps, lift: props.clearance * context.body.measure.stature };
}
