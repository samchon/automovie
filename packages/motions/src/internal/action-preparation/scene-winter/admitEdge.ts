import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanScene,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { BITE } from "./BITE";

/** Refuse an edge that does not bite the snow at a film second. */
export function admitEdge(
  board: IAutoMovieMotionHumanPropReader,
  edge: IAutoMovieMotionHumanScene.ISnowboardRide["edge"],
  t: number,
  snow: number,
): void {
  const other: IAutoMovieMotionHumanScene.ISnowboardRide["edge"] =
    edge === "leftEdge" ? "rightEdge" : "leftEdge";
  const biting: IAutoMovieRigidTransform | undefined = board.prepareSite?.(edge)(
    t,
  );
  const free: IAutoMovieRigidTransform | undefined = board.prepareSite?.(other)(
    t,
  );
  if (
    biting === undefined ||
    free === undefined ||
    biting.position.y >= free.position.y ||
    Math.abs(biting.position.y - snow) > BITE
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "edge",
      value: edge,
      reason:
        biting === undefined || free === undefined
          ? `${board.prop.subject} has no ${edge} and ${other}`
          : `at ${t.toFixed(3)} s the board's ${edge} is ${AutoMovieEngineVector3.distance(
              biting.position,
              { ...biting.position, y: snow },
            ).toFixed(
              3,
            )} m from the snow and ${biting.position.y < free.position.y ? "below" : "not below"} its ${other}`,
      fix: "roll the board's authored trajectory onto that edge on the snow plane at that second, or choose the other edge",
    });
}
