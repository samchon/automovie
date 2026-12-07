import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";
import { prepareHumanShapeFramingSphere } from "../../pose-clearance/prepareHumanShapeFramingSphere";
import { prepareReachesHumanArmCluster } from "../kinematics/prepareReachesHumanArmCluster";
import type { IHumanArmTrajectoryClustersCluster } from "../solver/IHumanArmTrajectoryClustersCluster";
import { prepareHumanArmTrajectoryClusters } from "../solver/prepareHumanArmTrajectoryClusters";
import type { IReverseFrame } from "./IReverseFrame";
import { OWNERS } from "./OWNERS";
import { boundsOf } from "./boundsOf";

export function prepareReverseFrame(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): IReverseFrame {
  const bounds: readonly IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry[] =
    boundsOf(frame);
  const clusters: readonly IHumanArmTrajectoryClustersCluster[] =
    prepareHumanArmTrajectoryClusters(frame.body);
  return {
    clusters,
    reaches: clusters.map(
      (
        cluster: IHumanArmTrajectoryClustersCluster,
      ): ReturnType<typeof prepareReachesHumanArmCluster> =>
        prepareReachesHumanArmCluster(cluster),
    ),
    overhang: OWNERS.map((owner: HumanArmSegment, o: number): number => {
      const screen: IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry =
        bounds[o]!;
      let out: number = 0;
      for (const collider of frame.colliders) {
        if (collider.owner !== owner) continue;
        for (const shape of collider.shapes) {
          const ball: { centre: IAutoMovieVector3; radius: number } =
            prepareHumanShapeFramingSphere(shape)(collider.pose);
          out = Math.max(
            out,
            AutoMovieEngineVector3.distance(ball.centre, screen.centre) +
              ball.radius -
              screen.radius,
          );
        }
      }
      return out;
    }),
  };
}
