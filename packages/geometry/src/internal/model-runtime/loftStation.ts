import type {
  IAutoMovieModelAnchor,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { compose, facing } from "../rigid-transforms/transform";
import {
  add,
  addScaled,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IModelPlacement } from "./IModelPlacement";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/** Cut the actual convex cell, including when adjacent sections have different support vertices. */
export function loftStation(
  placement: IModelPlacement, { section, angle, axes }: IAutoMovieModelAnchor.ISection,
): IAutoMovieTransform {
  const { forms, frame } = placement;
  if (section < 0 || section > forms.length)
    throw new RangeError("Station lies outside the loft");
  const i = Math.min(Math.floor(section), forms.length - 1);
  const form = forms[i]!;
  const hull = form.cell?.hull;
  if (!form.sections || !hull)
    throw new RangeError("Section stations require a solid loft");
  const [a, b] = form.sections;
  const [first, second] = axes ?? [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }];
  const x = normalize(first);
  const lean = dot(x, normalize(second));
  const z = normalize(addScaled(normalize(second), x, -lean));
  const n = cross(x, z);
  if (length(n) <= 0 || Math.abs(lean) > UNIT_TOLERANCE)
    throw new RangeError("Section axes must be orthogonal and nonzero");
  const d = subtract(b.centre, a.centre);
  if (Math.abs(dot(n, d)) <= 0)
    throw new RangeError("Loft stations need distinct section planes");
  for (const row of [a, b])
    for (const p of row.points)
      if (Math.abs(dot(n, subtract(p, row.centre))) > hull.tolerance)
        throw new RangeError("Section axes do not span the loft outlines");
  const t = section - i;
  const centre = t === 1 ? b.centre : add(a.centre, scale(d, t));
  if (angle === undefined) return compose(frame, facing(centre, x, d));
  const radians = (angle % 360) * Math.PI / 180;
  const direction = add(
    scale(x, Math.abs(angle % 180) === 90 ? 0 : cosBinary64(radians)),
    scale(z, angle % 180 === 0 ? 0 : sinBinary64(radians)),
  );
  let exit = Infinity;
  let normal: IAutoMovieVector3 | undefined;
  for (const face of hull.faces) {
    const denominator = dot(face.normal, direction);
    if (denominator <= 0) continue;
    // The cut may be coincident with a cap. Only a lateral face bounds the radial ray.
    if ((t === 0 || t === 1) &&
      face.loop.every((p) => Math.abs(dot(n, subtract(p, centre))) <= hull.tolerance)) continue;
    const distance = dot(face.normal, subtract(face.loop[0]!, centre)) /
      denominator;
    if (distance < exit) {
      exit = distance;
      normal = face.normal;
    }
  }
  if (!normal || exit <= 0)
    throw new RangeError("No outward crossing of the loft section");
  return compose(frame, facing(add(centre, scale(direction, exit)), normal, d));
}
