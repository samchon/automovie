import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanScene,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { BINDING } from "./BINDING";

/** Refuse a snowboard ride whose entry ankles miss the board's bindings. */
export function admitBindings(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISnowboardRide>,
  board: IAutoMovieMotionHumanPropReader,
): void {
  const ankles: readonly IAutoMovieVector3[] = [
    context.entry.feet.left.ankle,
    context.entry.feet.right.ankle,
  ];
  for (const binding of ["frontBinding", "rearBinding"] as const) {
    const site: IAutoMovieRigidTransform | undefined = board.prepareSite?.(
      binding,
    )(context.offset);
    const near: boolean =
      site !== undefined &&
      ankles.some(
        (ankle: IAutoMovieVector3): boolean =>
          Math.hypot(ankle.x - site.position.x, ankle.z - site.position.z) <=
          BINDING,
      );
    if (!near)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "on",
        value: binding,
        reason:
          site === undefined
            ? `${board.prop.subject} has no ${binding}`
            : `no foot stands within ${BINDING} m of the board's ${binding}`,
        fix: "step onto the board so each foot lands on its binding",
      });
  }
}
