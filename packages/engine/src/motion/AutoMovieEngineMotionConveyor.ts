import type {
  IAutoMovieMotionConveyor,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineSweepRotation } from "../geometry/AutoMovieEngineSweepRotation";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";

/** Carry links along a closed conveyor path. */
export namespace AutoMovieEngineMotionConveyor {
  /**
   * Prepare a band whose links share the same signed travel.
   *
   * Cumulative segment lengths support one binary search per read. Exact
   * corners take the outgoing tangent. Level links keep the frame's axes,
   * as escalator treads do on the incline (EN 115-1).
   */
  export function prepare(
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
}

/** Fixed interpolation and orientation of one nonempty segment. */
interface ISegment {
  start: number;
  span: number;
  origin: IAutoMovieVector3;
  step: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

/** Use the local basis X = axis, Z = tangent and Y = Z × X. */
function prepareOrientation(
  orientation: IAutoMovieMotionConveyor.IOrientation,
): (step: IAutoMovieVector3, span: number) => IAutoMovieQuaternion {
  if (orientation.type === "level") {
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    return (): IAutoMovieQuaternion => identity;
  }
  const axis: IAutoMovieVector3 = orientation.axis;
  return (step: IAutoMovieVector3, span: number): IAutoMovieQuaternion => {
      const zx: number = step.x / span;
      const zy: number = step.y / span;
      const zz: number = step.z / span;
      const basis: number[] = [
        axis.x,
        axis.y,
        axis.z,
        zy * axis.z - zz * axis.y,
        zz * axis.x - zx * axis.z,
        zx * axis.y - zy * axis.x,
        zx,
        zy,
        zz,
      ];
      const out: number[] = [0, 0, 0, 1];
      AutoMovieEngineSweepRotation.fromBasis(basis, 0, 3, 6, out, 0);
      return { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! };
  };
}
