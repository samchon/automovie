import type {
  IAutoMovieModelShapeOval,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { facing } from "../rigid-transforms/transform/facing";
import { rotateVector } from "../rotation/quaternion";
import { add, length, scale, subtract } from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";
import { convexForm } from "./convexForm";
import { ovalMatter } from "./ovalMatter";
import { ovalSection } from "./ovalSection";
import { radialDirections } from "./radialDirections";
import { roundSegments } from "./roundSegments";

/** Keep both equators in the single convex body. Each non-flat end terminates at one pole. */
export function ovalForm(
  shape: IAutoMovieModelShapeOval,
  moments: boolean = true,
): IModelForm {
  const { from, to } = shape;
  const a = { x: 0, y: 0, z: 0, ...from.offset };
  const b = { x: 0, y: 0, z: 0, ...to.offset };
  const direction = subtract(b, a);
  const span = length(direction);
  const { across, along } = ovalSection(shape);
  const depths = [shape.start, shape.end].map((end): number =>
    typeof end === "object" ? end.share * span : (end ?? 0),
  );
  // A dome curves both ways, so its facets share the error between the two.
  const within: number = depths.some(Boolean)
    ? DRAWN_DEVIATION / 2
    : DRAWN_DEVIATION;
  const sides: number = shape.sides ??
    roundSegments(Math.max(across, along), 360, { within });
  const latitudes: number = shape.latitudes ??
    roundSegments(Math.max(across, along, ...depths), 90, { within });
  if (from.part !== null || to.part !== null || !hypotBinary64(direction.y, direction.z) ||
    sides < 3 || !Number.isSafeInteger(latitudes) || latitudes < 1 || sides * latitudes * 6 > 0xffffffff)
    throw new RangeError("An oval needs resolved ends, a transverse X axis and a representable angular resolution");
  const ring = radialDirections(sides);
  const points: IAutoMovieVector3[] = [];
  for (const sign of [-1, 1]) {
    const depth: number = depths[sign < 0 ? 0 : 1]!;
    // Own dome depth product `share * span` can overflow binary64.
    if (depth < 0 || depth === Infinity)
      throw new RangeError("Invalid dome length");
    for (let k: number = 0; k < (depth ? latitudes : 1); ++k) {
      const angle = (Math.PI / 2) * (k / latitudes);
      const factor = cosBinary64(angle);
      const y = sign * (span / 2 + depth * sinBinary64(angle));
      for (const d of ring)
        points.push({ x: across * factor * d.x, y, z: along * factor * d.y });
    }
    if (depth) points.push({ x: 0, y: sign * (span / 2 + depth), z: 0 });
  }
  const frame = facing(scale(add(a, b), 0.5), direction, { x: 1, y: 0, z: 0 });
  const shift = shape.middle && rotateVector(frame.rotation, {
    x: shape.middle[0], y: 0, z: shape.middle[1],
  });
  const translation = shift ? add(frame.translation, shift) : frame.translation;
  // Adding the local offset to an extreme placement can overflow.
  if (shift && (Math.abs(translation.x) === Infinity || Math.abs(translation.y) === Infinity ||
      Math.abs(translation.z) === Infinity))
    throw new RangeError("The shifted oval centre is outside the coordinate range.");
  const form: IModelForm = {
    ...convexForm(points, moments),
    // Facets that nobody stated only draw the round bar.
    ...(moments && (shape.sides ?? shape.latitudes) === undefined &&
      ovalMatter(across, along, span, [depths[0]!, depths[1]!])),
    frame: shift ? { ...frame, translation } : frame,
  };
  if (depths.some(Boolean)) return form;
  const placed: IAutoMovieVector3[] = points.map(
    preparePoint({
      position: translation,
      rotation: frame.rotation,
    }),
  );
  return {
    ...form,
    ends: [
      { centre: shift ? add(a, shift) : a, points: placed.slice(0, sides) },
      { centre: shift ? add(b, shift) : b, points: placed.slice(sides) },
    ],
  };
}
