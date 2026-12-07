import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareOf as humanSupportCarryPrepareOf } from "../carrier-support/human-support-carry/prepareOf";
import type { IHumanStandSettle } from "../foot-support/IHumanStandSettle";

/**
 * Carry the stance from its entry world frame along its bearing prop.
 */
export function prepareStandCarry(
  context: IAutoMovieMotionHumanActionContext,
  on: IHumanStandSettle["on"],
): ReturnType<typeof humanSupportCarryPrepareOf> | undefined {
  if (on === undefined) return undefined;
  const prop: IAutoMovieMotionHumanPropReader = context.prop(on.prop);
  const offset: number = context.offset;
  const origin: IAutoMovieRigidTransform = prop.frame(offset);
  const carry: ReturnType<typeof humanSupportCarryPrepareOf> = humanSupportCarryPrepareOf(
    origin,
    (t: number): IAutoMovieRigidTransform => prop.frame(t),
  );
  return (t, read) => carry(t, read ?? (t === offset ? origin : undefined));
}
