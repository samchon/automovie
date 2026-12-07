import type { AutoMovieEngineNavigationMesh } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieMotionHumanNavigation,
} from "../../authoring/AutoMovieMotionHumanNavigation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Read the mesh's continuous walking path in world metres. */
export function readHumanWalkPath(
  props: AutoMovieMotionHumanNavigation.IWalkPath,
): readonly [IAutoMovieVector3, ...IAutoMovieVector3[]] {
  const routed: ReturnType<AutoMovieEngineNavigationMesh.IPrepared["route"]> =
    props.mesh.route(props.from, props.to);
  if (!routed.success)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: routed.axis,
      value: routed.value,
      reason: `the navigation mesh refused the floor route (${routed.type})`,
      fix: routed.fix,
    });
  const { length, links, waypoints }: AutoMovieEngineNavigationMesh.IRoute =
    routed.value;
  AutoMovieMotionHumanRefusal.Bound.above("path", length, 0, "m");
  AutoMovieMotionHumanRefusal.Bound.within("links", links.length, 0, 0);
  const [, first, ...remaining]: IAutoMovieVector3[] = waypoints;
  return [first!, ...remaining];
}
