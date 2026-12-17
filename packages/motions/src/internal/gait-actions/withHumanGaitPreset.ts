import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { preserveHumanSettlement } from "../part-composition/preserveHumanSettlement";

/** Apply the gait row's prescribed fields after the caller's remaining inputs. */
export function withHumanGaitPreset<Params extends object, Preset extends object>(
  context: IAutoMovieMotionHumanActionContext<Params>,
  preset: Preset,
): IAutoMovieMotionHumanActionContext<Omit<Params, keyof Preset> & Preset> {
  return preserveHumanSettlement(context, {
    ...context,
    params: { ...context.params, ...preset },
  });
}
