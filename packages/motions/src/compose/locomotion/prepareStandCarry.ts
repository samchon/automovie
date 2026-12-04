import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import type { IHumanStandSettle } from "../../internal/foot-support/IHumanStandSettle";

/* Carry the stance from its entry world frame along its bearing prop. */
export function prepareStandCarry(
  context: IAutoMovieMotionHumanActionContext,
  on: IHumanStandSettle["on"],
): ReturnType<typeof HumanSupportCarry.prepareOf> | undefined {
  if (on === undefined) return undefined;
  const prop: IAutoMovieMotionHumanPropReader = context.prop(on.prop);
  const offset: number = context.offset;
  const origin: IAutoMovieRigidTransform = prop.frame(offset);
  const carry: ReturnType<typeof HumanSupportCarry.prepareOf> = HumanSupportCarry.prepareOf(
    origin,
    (t: number): IAutoMovieRigidTransform => prop.frame(t),
  );
  return (t, read) => carry(t, read ?? (t === offset ? origin : undefined));
}
