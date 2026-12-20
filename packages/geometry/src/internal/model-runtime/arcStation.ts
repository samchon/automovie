import type {
  IAutoMovieModelAnchor, IAutoMovieModelEllipticArc, IAutoMovieModelShapePath, IAutoMovieTransform,
} from "@automovie/interface";

import { ellipseAxes } from "../model-form/ellipseAxes";
import { facing } from "../rigid-transforms/transform/facing";

export function arcStation(
  shape: IAutoMovieModelShapePath, { arc, angle }: IAutoMovieModelAnchor.IArc,
): IAutoMovieTransform {
  const source = shape.points.filter((p): p is IAutoMovieModelEllipticArc => "center" in p)[arc];
  if (!source) throw new RangeError(`Missing path arc ${arc}`);
  const { center, from, to } = source;
  const sign = Math.sign(to - from);
  const delta = ((sign * (angle - from)) % 360 + 360) % 360;
  if (!(delta <= Math.abs(to - from))) throw new RangeError("The angle lies outside the selected arc");
  const { x, y } = ellipseAxes(source);
  const radians = (angle % 360) * Math.PI / 180;
  const c = Math.abs(angle % 180) === 90 ? 0 : Math.cos(radians);
  const s = angle % 180 === 0 ? 0 : Math.sin(radians);
  return facing({ x: center.x + x * c, y: center.y + y * s, z: 0 },
    { x: c / x, y: s / y, z: 0 }, { x: -sign * s * x, y: sign * c * y, z: 0 });
}
