import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelEllipticArc,
  IAutoMovieModelShapePath,
  IAutoMovieTransform,
} from "@automovie/interface";

import { arcSegments } from "../model-form/arcSegments";
import { ellipseAxes } from "../model-form/ellipseAxes";
import { facing } from "../rigid-transforms/transform/facing";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

export function arcStation(
  shape: IAutoMovieModelShapePath, { arc, angle }: IAutoMovieModelAnchor.IArc,
): IAutoMovieTransform {
  const source = shape.points.filter(
    (p): p is IAutoMovieModelEllipticArc => "center" in p,
  )[arc];
  if (!source) throw new RangeError(`Missing path arc ${arc}`);
  const { center, from, to } = source;
  const sign = Math.sign(to - from);
  const delta = ((sign * (angle - from)) % 360 + 360) % 360;
  if (delta > Math.abs(to - from))
    throw new RangeError("The angle lies outside the selected arc");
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
