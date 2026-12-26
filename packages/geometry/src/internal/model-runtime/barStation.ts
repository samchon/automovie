import type {
  IAutoMovieModelAnchor,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ovalSection } from "../model-form/ovalSection";
import { compose, facing } from "../rigid-transforms/transform";
import type { IModelPlacement } from "./IModelPlacement";
import {
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";

/** Parameters on the bar's spine exclude its rounded end caps. */
export function barStation(
  { element: { shape }, forms, frame }: IModelPlacement, { at, angle }: IAutoMovieModelAnchor.IShare,
): IAutoMovieTransform {
  if (at < 0 || at > 1)
    throw new RangeError("A station needs a share in [0,1]");
  const x = { x: 1, y: 0, z: 0 };
  const y = { x: 0, y: 1, z: 0 };
  const z = { x: 0, y: 0, z: 1 };
  if (shape.type === "oval") {
    const span = hypotBinary64(
      (shape.to.offset?.x ?? 0) - (shape.from.offset?.x ?? 0),
      (shape.to.offset?.y ?? 0) - (shape.from.offset?.y ?? 0),
      (shape.to.offset?.z ?? 0) - (shape.from.offset?.z ?? 0),
    );
    const point = { x: 0, y: span * (at - 0.5), z: 0 };
    let normal: IAutoMovieVector3 = x;
    if (angle !== undefined) {
      const { across, along } = ovalSection(shape);
      const radians = (angle % 360) * Math.PI / 180;
      const c = Math.abs(angle % 180) === 90 ? 0 : cosBinary64(radians);
      const s = angle % 180 === 0 ? 0 : sinBinary64(radians);
      point.x = across * c;
      point.z = along * s;
      normal = { x: c / across, y: 0, z: s / along };
    }
    return compose(compose(frame, forms[0]!.frame), facing(point, normal, y));
  }
  if (shape.type !== "bar" && shape.type !== "strut" && shape.type !== "plate")
    throw new RangeError("The selected part has no straight or segmented spine");
  if (angle !== undefined && shape.type !== "bar")
    throw new RangeError("A straight strut or plate takes no station angle");
  const ordinal = Math.min(Math.floor(at * forms.length), forms.length - 1);
  const segment = forms[ordinal]!;
  if (
    segment.geometry.type !== "primitive" ||
    !("height" in
    segment.geometry.shape)
  )
    throw new RangeError("Expected a bar with measurable length");
  const solid = segment.geometry.shape;
  const base = compose(frame, segment.frame);
  if (shape.type === "plate" && solid.type === "box")
    return compose(base, facing({ x: 0, y: 0, z: (at - 0.5) * solid.depth }, y, z));
  const point = {
    x: 0,
    y: (at * forms.length - ordinal - 0.5) * solid.height,
    z: 0,
  };
  let normal: IAutoMovieVector3 = x;
  if (angle !== undefined && solid.type === "box") {
    const radians = (angle % 360) * Math.PI / 180;
    const c = cosBinary64(radians);
    const s = sinBinary64(radians);
    const a = Math.abs(c) / solid.width;
    const b = Math.abs(s) / solid.depth;
    const radius = 0.5 / Math.max(a, b);
    point.x = c * radius;
    point.z = s * radius;
    normal = a >= b ? { ...x, x: Math.sign(c) } : { ...z, z: Math.sign(s) };
  }
  return compose(base, facing(point, normal, y));
}
