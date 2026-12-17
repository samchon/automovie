import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { SupportWalkInstant } from "./SupportWalkInstant";
import { compileHumanCoupledSupportedWalk } from "./compileHumanCoupledSupportedWalk";
import { measureSupportedDrape } from "./measureSupportedDrape";
import { prepareSupportWalk } from "./prepareSupportWalk";

/**
 * `AutoMovieMotionHumanSocial.supportedWalk`.
 *
 * @param context The helped person's context and the two helpers.
 * @returns The prepared drape and walk.
 */
export function humanCoupledSupportedWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportedWalk>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { helper, second } = context.params;
  const drape = measureSupportedDrape(context);
  if (!drape.success) return drape;
  const support: ReturnType<typeof prepareSupportWalk> = prepareSupportWalk(
    context,
    "helped",
    [
      { role: "helper", subject: helper },
      { role: "second", subject: second },
    ],
    drape.value.duration,
  );
  if (!support.success && support.value === null)
    return withContactWarnings({ ...support, value: null }, drape);
  const { phases, walk }: NonNullable<typeof support.value> = support.value!;
  if (!support.success)
    return withContactWarnings(prepareHumanBaseOnly(context, {
        clocks: [phases],
        parts: [{ ...support, value: walk }],
      }), drape);
  function arm(
    side: AutoMovieHumanSide,
    goal: IAutoMovieMotionHumanEffectorGoal,
  ): Omit<IAutoMovieMotionHumanReach.IArm<SupportWalkInstant>, "phases"> {
    return {
      side,
      stages: [{ type: "goal", goal, start: "walk", end: "end" }],
      beneath: walk,
      recourse: [],
    };
  }
  const composed: ReturnType<typeof compileHumanCoupledSupportedWalk> = compileHumanCoupledSupportedWalk(
    context,
    {
      clocks: [phases],
      parts: [walk],
      operands: [
        {
          type: "reachBoth",
          props: {
            left: arm("left", drape.value.left),
            right: arm("right", drape.value.right),
          },
        },
      ],
    },
  );
  return withContactWarnings(composed, drape, support);
}
