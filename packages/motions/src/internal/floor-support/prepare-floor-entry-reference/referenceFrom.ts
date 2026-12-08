import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { prepareHips } from "../prepareHips";

/**
 * An upright stance at the entry, the reference a floor law measures its
 * geometry from when the body is not standing: over the floor under the
 * entry's hips, or under the middle of its ankles, heading the entry's way.
 * It is only the law's measure and is never shown, since the law blends from
 * the displayed entry (`stand.posture` at a floor point read off it).
 */
export function referenceFrom(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "entry">,
  over: "hips" | "feet",
  entered: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const at: IAutoMovieVector3 =
    over === "hips"
      ? prepareHips(context.body)(entered)
      : AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            context.entry.feet.left.ankle,
            context.entry.feet.right.ankle,
          ),
          0.5,
        );
  return prepareStandPosture(context.body)(
    { x: at.x, y: 0, z: at.z },
    context.entry.posture.yaw,
  );
}
