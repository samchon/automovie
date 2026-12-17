import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { compileHumanCoupledSupportingWalk } from "./compileHumanCoupledSupportingWalk";
import { prepareSupportWalk } from "./prepareSupportWalk";
import { prepareSupportingDrape } from "./prepareSupportingDrape";
import { supportWalkHolds } from "./supportWalkHolds";

/**
 * `AutoMovieMotionHumanSocial.supportingWalk`.
 *
 * @param context The helper's context, the helped person and the other helper.
 * @returns The prepared holds and walk.
 */
export function humanCoupledSupportingWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCoupled.ISupportingWalk>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { of: helped, beside, side } = context.params;
  const support: ReturnType<typeof prepareSupportWalk> = prepareSupportWalk(
    context,
    side === "left" ? "helper" : "second",
    [
      { role: "helped", subject: helped },
      { role: side === "left" ? "second" : "helper", subject: beside },
    ],
    0,
  );
  if (!support.success && support.value === null)
    return { ...support, value: null };
  const { phases, walk }: NonNullable<typeof support.value> = support.value!;
  if (!support.success)
    return prepareHumanBaseOnly(context, {
      clocks: [phases],
      parts: [{ ...support, value: walk }],
    });
  const linked = compileHumanCoupledSupportingWalk(context, {
    clocks: [phases],
    parts: [walk],
    operands: [
      {
        type: "meetingLink",
        props: {
          partner: helped,
          holds: supportWalkHolds(side),
          role: "lead",
          start: "walk",
        },
      },
    ],
  });
  if (!linked.success) return withContactWarnings(linked, support);
  const drape = prepareSupportingDrape(
    context,
    linked.value,
    phases.time("walk"),
    "place",
  );
  if (!drape.success) return withContactWarnings(drape, support, linked);
  return withContactWarnings(
    {
      success: true,
      value: {
        ...linked.value,
        tracks: [...drape.value.tracks, ...linked.value.tracks],
      },
    },
    support,
    linked,
    drape,
  );
}
