import type {
  IAutoMovieMotionConveyor,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineSweepRotation } from "../geometry/AutoMovieEngineSweepRotation";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";

/**
 * Conveyors: links carried around a closed path by one band travel, such as
 * escalator treads, walkway pallets, handrails, chain lifts, ski lifts and
 * tank tracks.
 */
export namespace AutoMovieEngineMotionConveyor {
  /**
   * Prepare a conveyor whose band points sit at loop station
   * `(station + travel(t)) mod length` at film second `t`.
   *
   * Every link reads the same travel, so the links keep their spacing and
   * move together, and a station is a pure function of time with no drift:
   * the arc-length bookkeeping of conveyor and escalator practice, where the
   * step band and handrail run at one speed (EN 115-1). The path is a closed
   * polyline measured by arc length; a station is found by binary search over
   * its cumulative lengths, prepared once. A `level` link keeps the conveyor
   * frame's axes, as escalator treads stay level on the incline; a `tangent`
   * link turns with each segment, constant along it, so a sprocket is rounded
   * by giving its arc as vertices.
   *
   * @param props The closed path, the band's travel and the links'
   *   orientation.
   * @returns The prepared conveyor, or a refusal when the path has fewer than
   *   two vertices or no length.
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
    // Cumulative station at each vertex, and the closing vertex's total.
    const stations: number[] = [0];
    for (let i: number = 0; i < path.length; ++i) {
      const a: IAutoMovieVector3 = path[i]!;
      const b: IAutoMovieVector3 = path[(i + 1) % path.length]!;
      stations.push(stations[i]! + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
    }
    const length: number = stations[path.length]!;
    if (length <= 0)
      return { success: false, reason: "the closed path has no length" };
    const orientation: (segment: number) => IAutoMovieQuaternion =
      prepareOrientation(props.orientation, path, stations);
    const { travel }: IAutoMovieMotionConveyor.IProps = props;
    function stationAt(index: number): number {
      return stations[index]!;
    }
    return {
      success: true,
      value: {
        length,
        frame: (station: number): ((t: number) => IAutoMovieTransform) => {
          return (t: number): IAutoMovieTransform => {
            const s: number =
              (((station + travel(t)) % length) + length) % length;
            // The last vertex whose station is not beyond `s`: a zero-length
            // segment is always followed by one starting at the same station,
            // which the search prefers, so the chosen segment has length.
            const k: number = AutoMovieEngineKeyframeSearch.segment(
              stations.length,
              stationAt,
              s,
              "next",
            );
            const a: IAutoMovieVector3 = path[k]!;
            const b: IAutoMovieVector3 = path[(k + 1) % path.length]!;
            const u: number =
              (s - stations[k]!) / (stations[k + 1]! - stations[k]!);
            return {
              translation: {
                x: a.x + (b.x - a.x) * u,
                y: a.y + (b.y - a.y) * u,
                z: a.z + (b.z - a.z) * u,
              },
              rotation: { ...orientation(k) },
              scale: { x: 1, y: 1, z: 1 },
            };
          };
        },
      },
    };
  }
}

/*
 * The links' rotation per segment, prepared once: identity for level links;
 * for tangent links the basis `X = axis`, `Z = the segment's direction`,
 * `Y = Z × X`.
 */
function prepareOrientation(
  orientation: IAutoMovieMotionConveyor.IOrientation,
  path: readonly IAutoMovieVector3[],
  stations: readonly number[],
): (segment: number) => IAutoMovieQuaternion {
  if (orientation.type === "level") {
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    return (): IAutoMovieQuaternion => identity;
  }
  const axis: IAutoMovieVector3 = orientation.axis;
  const rotations: IAutoMovieQuaternion[] = path.map(
    (a: IAutoMovieVector3, i: number): IAutoMovieQuaternion => {
      const b: IAutoMovieVector3 = path[(i + 1) % path.length]!;
      const span: number = stations[i + 1]! - stations[i]!;
      if (span === 0) return { x: 0, y: 0, z: 0, w: 1 };
      const zx: number = (b.x - a.x) / span;
      const zy: number = (b.y - a.y) / span;
      const zz: number = (b.z - a.z) / span;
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
    },
  );
  return (segment: number): IAutoMovieQuaternion => rotations[segment]!;
}
