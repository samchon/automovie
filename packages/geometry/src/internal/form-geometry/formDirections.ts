import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IFormArc } from "./IFormArc";

// Manifold 84d02588223e1a9a19b458c10b9eed397f96ee1e,
// src/constructors.cpp:307-440. Keep partial end planes and wrap full turns.
// Call after charging the emitted corners. The second coordinate becomes Z.
/**
 * @reference [Manifold](https://github.com/elalish/manifold): the directions of a
 * revolution
 */
export function formDirections(
  arc: IFormArc,
  radii: "vertex" | "face",
): IAutoMovieResult<IAutoMovieVector2[], IAutoMovieGeometryError, null> {
  const { from, to, segments } = arc;
  const span: number = to - from;
  const step: number = span / segments;
  if (!Number.isSafeInteger(segments) || segments <= 0 ||
    span > 360 || step <= 0 || step >= 180)
    return refuseGeometry("construction", "Each sector must span less than half a turn and the arc at most one turn.", {
      path: "$input.arc", value: arc,
    });
  // Projecting either corner onto the sector bisector gives the apothem.
  const scale: number = radii === "face"
    ? 1 / cosBinary64(step * Math.PI / 360)
    : 1;
  const count: number = span === 360 ? segments : segments + 1;
  const points: IAutoMovieVector2[] = [];
  const direction: Float64Array = new Float64Array(2);
  for (let k: number = 0; k < count; ++k) {
    const angle: number = (from % 360) + span * k / segments;
    const half: number = angle % 180;
    writeSineCosine(angle * (Math.PI / 180), direction, 0);
    const x: number = Math.abs(half) === 90 ? 0 : direction[1]! * scale;
    const y: number = half === 0 ? 0 : direction[0]! * scale;
    const previous: IAutoMovieVector2 | undefined = points[k - 1];
    if (previous && previous.x * y <= previous.y * x)
      return refuseGeometry("construction", "Sector directions collapse or reverse at this angular resolution.", {
        path: "$input.arc", value: arc,
      });
    points.push({ x, y });
  }
  if (
    span === 360 &&
    points[count -
    1]!.x * points[0]!.y <= points[count -
    1]!.y * points[0]!.x
  )
    return refuseGeometry("construction", "Closing sector collapses or reverses.", {
      path: "$input.arc", value: arc,
    });
  return { success: true, value: points };
}
