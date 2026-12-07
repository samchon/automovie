import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineEnvelope } from "../../motion/AutoMovieEngineEnvelope";
import type { AutoMovieEngineMotionPath } from "../../motion/AutoMovieEngineMotionPath";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";
import type { IPlacedLeaf } from "./IPlacedLeaf";
import type { IPathBake as IBakeMotionPathPathBake } from "./bake-motion-path/IPathBake";
import type { IPathLeaf as IBakeMotionPathPathLeaf } from "./bake-motion-path/IPathLeaf";
import { prepareCubic as bakeMotionPathPrepareCubic } from "./bake-motion-path/prepareCubic";
import { bakeMotionPath } from "./bakeMotionPath";
import type { IPathCubic as ICatmullRomSegmentPathCubic } from "./catmull-rom-segment/IPathCubic";
import { straightSegment } from "./catmull-rom-segment/straightSegment";
import { catmullRomSegment } from "./catmullRomSegment";
import { closingTwist } from "./closingTwist";
import { neighbour } from "./neighbour";
import { prepareLeafSample } from "./prepareLeafSample";
import { prepareNearest } from "./prepareNearest";
import { prepareSample } from "./prepareSample";

/**
 * Prepares a path through points, measured by arc length.
 */
export function pathPrepare(
  props: AutoMovieEngineMotionPath.IProps,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionPath.IPrepared>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionPath.RefusalKind> {
  const points: readonly IAutoMovieVector3[] = props.points;
  const closed: boolean = props.closed ?? false;
  const least: number = closed ? 3 : 2;
  if (points.length < least)
    return refuseKernel(
      "points",
      "points",
      points.length,
      `Give at least ${least} points.`,
      { minimum: least, unit: "points" },
    );
  const spans: number = closed ? points.length : points.length - 1;
  for (let i: number = 0; i < spans; ++i) {
    const next: number = (i + 1) % points.length;
    if (AutoMovieEngineVector3.distance(points[i]!, points[next]!) === 0)
      return refuseKernel(
        "coincident",
        `points[${next}]`,
        0,
        "Drop one of the two equal consecutive points.",
      );
  }
  const tilt: readonly number[] =
    props.tilt ?? new Array<number>(points.length).fill(0);
  if (tilt.length !== points.length)
    return refuseKernel(
      "tilt",
      "tilt",
      tilt.length,
      "Give one tilt per point.",
      { minimum: points.length, maximum: points.length, unit: "tilts" },
    );
  const segments: ICatmullRomSegmentPathCubic[] = [];
  for (let i: number = 0; i < spans; ++i)
    segments.push(
      props.join === "straight"
        ? straightSegment(points[i]!, points[(i + 1) % points.length]!)
        : catmullRomSegment(
            neighbour(points, closed, i - 1),
            points[i]!,
            points[(i + 1) % points.length]!,
            neighbour(points, closed, i + 2),
          ),
    );
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    props.up ?? { x: 0, y: 1, z: 0 },
  );
  const across: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.cross(
      up,
      bakeMotionPathPrepareCubic(segments[0]!).tangent(0),
    ),
  );
  if (across <= Number.EPSILON)
    return refuseKernel(
      "up",
      "up",
      across,
      "Give an up direction across the path's first tangent.",
      { minimum: 0, unit: "sine of the angle to the tangent" },
    );
  const bake: IBakeMotionPathPathBake = bakeMotionPath(segments, up);
  const twistPerMetre: number = closed ? closingTwist(bake) / bake.length : 0;
  const roll: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  const tilted: readonly ((u: number) => number)[] = segments.map(
    (_: ICatmullRomSegmentPathCubic, index: number): ((u: number) => number) =>
      AutoMovieEngineEnvelope.prepareLerp(
        tilt[index]!,
        tilt[(index + 1) % tilt.length]!,
      ),
  );
  const placed: readonly IPlacedLeaf[] = bake.leaves.map(
    (leaf: IBakeMotionPathPathLeaf): IPlacedLeaf => ({
      leaf,
      sample: prepareLeafSample(
        leaf,
        bake.cubics[leaf.segment]!,
        tilted[leaf.segment]!,
        twistPerMetre,
        roll,
      ),
    }),
  );
  return {
    success: true,
    value: {
      length: bake.length,
      closed,
      at: prepareSample(bake.length, closed, placed),
      nearest: prepareNearest(segments, bake, placed),
    },
  };
}
