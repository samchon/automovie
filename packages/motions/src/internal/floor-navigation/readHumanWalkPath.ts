import type { AutoMovieEngineNavigationMesh } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieMotionHumanNavigation,
} from "../../authoring/AutoMovieMotionHumanNavigation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanMotionRefusals } from "../human-refusal-diagnostics/HumanMotionRefusals";

/** Read the mesh's continuous walking path in world metres. */
export function readHumanWalkPath(
  props: AutoMovieMotionHumanNavigation.IWalkPath,
): readonly [IAutoMovieVector3, ...IAutoMovieVector3[]] {
  const routed: ReturnType<AutoMovieEngineNavigationMesh.IPrepared["route"]> =
    props.mesh.route(props.from, props.to);
  if (!routed.success)
    throw new HumanMotionRefusals(routed.errors.map((finding) => ({
      refusal: new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: finding.path === "$input.from" ? "from" : "to",
        value: finding.value,
        reason: finding.reason,
        fix: finding.fix,
      }),
      point: finding.location?.point,
    })));
  const { length, links, waypoints }: AutoMovieEngineNavigationMesh.IRoute =
    routed.value;
  AutoMovieMotionHumanRefusal.Bound.above("path", length, 0, "m");
  AutoMovieMotionHumanRefusal.Bound.within("links", links.length, 0, 0);
  const [, first, ...remaining]: IAutoMovieVector3[] = waypoints;
  return [first!, ...remaining];
}
