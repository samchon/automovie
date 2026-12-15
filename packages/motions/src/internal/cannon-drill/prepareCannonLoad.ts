import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanCannon } from "../../templates/cannon/AutoMovieMotionHumanCannon";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";

/** Prepare No. 2 placing the held charge or shot into the gun's muzzle socket. */
export function prepareCannonLoad(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCannon.ILoad>,
): ReturnType<typeof AutoMovieMotionHumanHandling.putDown> {
  const params: AutoMovieMotionHumanCannon.ILoad = context.params;
  return AutoMovieMotionHumanHandling.putDown({
    ...context,
    params: {
      type: "socket",
      prop: params.charge,
      onto: {
        prop: params.gun,
        point: params.socket ?? "muzzle",
        ...(params.via === undefined ? {} : { via: params.via }),
      },
      ...(params.hand === undefined ? {} : { hand: params.hand }),
      ...(params.yaw === undefined ? {} : { yaw: params.yaw }),
      ...(params.rotation === undefined ? {} : { rotation: params.rotation }),
    },
  });
}
