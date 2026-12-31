import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelEllipticArc,
  IAutoMovieModelShapePath,
  IAutoMovieTransform,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { arcSegments } from "../model-form/arcSegments";
import { ellipseAxes } from "../model-form/ellipseAxes";
import { facing } from "../rigid-transforms/transform/facing";

export function arcStation(
  shape: IAutoMovieModelShapePath, { arc, angle }: IAutoMovieModelAnchor.IArc,
): IAutoMovieTransform {
  const source = shape.points.filter(
    (p): p is IAutoMovieModelEllipticArc => "center" in p,
  )[arc];
  if (!source) throw new RangeError(`Missing path arc ${arc}`);
  const { center, from, to } = source;
  const sign: number = Math.sign(to - from);
  const span: number = Math.abs(to - from);
  const signed: number = sign * (angle - from);
  const raw: number = signed % 360;
  let delta: number = raw < 0 ? raw + 360 : raw === 0 ? 0 : raw;
  if (delta > span) {
    const wrapped: boolean = raw < 0 || signed >= 360 || signed <= -360;
    const wrapTol: number =
      4 * Number.EPSILON * Math.max(360, Math.abs(angle), Math.abs(from));
    if (wrapped && delta <= span + wrapTol) delta = span;
    else throw new RangeError("The angle lies outside the selected arc");
  }
  const radii = ellipseAxes(source);
  const { x, y } = radii;
  const radians = (angle % 360) * Math.PI / 180;
  const c = Math.abs(angle % 180) === 90 ? 0 : cosBinary64(radians);
  const s = angle % 180 === 0 ? 0 : sinBinary64(radians);
  // A vertex-defined ellipse is the generating curve. For a face-defined
  // polygon each edge projects to one unit on its sector bisector before
  // stretching. Intersect the station ray with that tangent.
  const step: number = Math.abs(to - from) / arcSegments(source, radii);
  const half: number = step / 2;
  const radius: number = source.touch === "face"
    ? 1 / cosBinary64((delta % step - half) * Math.PI / 180)
    : 1;
  return facing(
    { x: center.x + x * c * radius, y: center.y + y * s * radius, z: 0 },
    { x: c / x, y: s / y, z: 0 },
    { x: -sign * s * x, y: sign * c * y, z: 0 },
  );
}
