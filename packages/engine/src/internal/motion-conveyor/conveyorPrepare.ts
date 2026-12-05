import type { IAutoMovieMotionConveyor, IAutoMovieVector3, IAutoMovieQuaternion, IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

import type { ISegment } from "./ISegment";
import { prepareOrientation } from "./prepareOrientation";

/**
 * Prepare a band whose links share the same signed travel.
 */
export function conveyorPrepare(
  props: IAutoMovieMotionConveyor.IProps,
): IAutoMovieMotionConveyor.ISuccess | IAutoMovieMotionConveyor.IFailure {
  const path: readonly IAutoMovieVector3[] = props.path;
  if (path.length < 2)
    return {
      success: false,
      reason: `a closed path needs two vertices, not ${path.length}`,
    };
  const segments: ISegment[] = [];
  let length: number = 0;
  const rotation: (step: IAutoMovieVector3, span: number) => IAutoMovieQuaternion =
    prepareOrientation(props.orientation);
  for (let i: number = 0; i < path.length; ++i) {
    const a: IAutoMovieVector3 = path[i]!;
    const b: IAutoMovieVector3 = path[(i + 1) % path.length]!;
    const step: IAutoMovieVector3 = {
      x: b.x - a.x,
      y: b.y - a.y,
      z: b.z - a.z,
    };
    const end: number = length + Math.hypot(step.x, step.y, step.z);
    const span: number = end - length;
    if (span === 0) continue;
    segments.push({
      start: length,
      span,
      origin: { ...a },
      step,
      rotation: rotation(step, span),
    });
    length = end;
  }
  if (length <= 0)
    return { success: false, reason: "the closed path has no length" };
  const { travel }: IAutoMovieMotionConveyor.IProps = props;
  const firstAfter: (station: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      segments.length,
      (index: number): number => segments[index]!.start,
    );
  return {
    success: true,
    value: {
      length,
      frame: (station: number): ((t: number) => IAutoMovieTransform) =>
        (t: number): IAutoMovieTransform => {
          const s: number =
            AutoMovieEngineMath.positiveModulo(station + travel(t), length);
          const segment: ISegment = segments[firstAfter(s) - 1]!;
          const u: number = (s - segment.start) / segment.span;
          return {
            translation: {
              x: segment.origin.x + segment.step.x * u,
              y: segment.origin.y + segment.step.y * u,
              z: segment.origin.z + segment.step.z * u,
            },
            rotation: { ...segment.rotation },
            scale: { x: 1, y: 1, z: 1 },
          };
        },
    },
  };
}
