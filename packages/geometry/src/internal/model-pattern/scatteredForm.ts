import type {
  IAutoMovieMesh,
  IAutoMovieModelAnchor,
  IAutoMovieModelShapePattern,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import { drawnForm } from "../model-form/drawnForm";
import { formsMesh } from "../model-form/formsMesh";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { bendAlong } from "../model-vegetation/bendAlong";
import { scatterCopies } from "../model-vegetation/scatterCopies";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { oneSidedArea } from "./oneSidedArea";
import { shadeCopies } from "./shadeCopies";

/**
 * Draw the scattered copies of one element as one mesh, whose frame is the place that
 * bears them.
 *
 * Every copy is matter of its own, so points that the element shares by name are
 * shared by none of its copies.
 */
export function scatteredForm(
  id: string, rule: IAutoMovieModelShapePattern.IScatter, forms: readonly IModelForm[],
  part: (name: string) => IModelPlacement, anchor: (
    a: IAutoMovieModelAnchor,
  ) => IAutoMovieTransform,
  tell?: (reason: string) => void,
): IModelForm {
  const { place, vary, shade, stem } = rule;
  if (stem && (stem.length <= 0 || stem.radius <= 0 || (stem.tip ??
    stem.radius) <= 0 || stem.stiffness <= 0 ||
    stem.density <= 0 || stem.damping <= 0 || stem.damping >= 1))
    throw new RangeError("Invalid stem of a scattered copy");
  const element: IAutoMovieMesh = formsMesh(forms);
  const area: number = place.type === "cover" || shade || stem
    ? oneSidedArea(forms, tell)
    : 0;
  const { frame, count, unit, read } = scatterCopies(
    id,
    rule,
    area,
    part,
    anchor,
    tell,
  );
  const corners: IAutoMovieVector3[] = [];
  let height: number = 0;
  for (let k: number = 0; k < element.positions.length; k += 3) {
    corners.push({
      x: element.positions[k]!,
      y: element.positions[k + 1]!,
      z: element.positions[k + 2]!,
    });
    height = Math.max(height, element.positions[k + 1]!);
  }
  if (vary?.bend && height <= 0)
    throw new RangeError("An element that bends needs a height along its Y axis");
  const vertices: number = corners.length;
  const faces: ArrayLike<number> = element.indices!;
  const failure = formCapacityFailure(count * vertices, count * faces.length, {
    vertices: 0xffffffff,
    indices: 0xffffffff,
  });
  if (failure) throw new FormFailure("model.pattern", failure.errors);
  const own: ArrayLike<number> | null = element.normals;
  const positions: number[] = new Array<number>(3 * count * vertices);
  const normals: number[] | null = own &&
    new Array<number>(3 * count * vertices);
  const indices: number[] = new Array<number>(count * faces.length);
  const tones: number[] = [];
  for (let i: number = 0; i < count; ++i) {
    const { origin, rotation, size, bend, tone } = read(i);
    const at = preparePoint({ position: origin, rotation });
    const arc: number = bend * (Math.PI / 180);
    tones.push(tone);
    for (const [k, corner] of corners.entries()) {
      const bent = arc ? bendAlong(corner, height, arc) : undefined;
      const { x, y, z } = bent ?? corner;
      const p: IAutoMovieVector3 = at({
        x: x * size,
        y: y * size,
        z: z * size,
      });
      const to: number = 3 * (i * vertices + k);
      positions[to] = p.x;
      positions[to + 1] = p.y;
      positions[to + 2] = p.z;
      if (!own || !normals) continue;
      // Preserve the sign of zero even on a horizontal, unbent element.
      const sin = bent?.sin ?? arc * (corner.y / (height || 1));
      const cos = bent?.cos ?? 1;
      const [up, out] = [own[3 * k + 1]!, own[3 * k + 2]!];
      const n: IAutoMovieVector3 = rotateVector(rotation, {
        x: own[3 * k]!,
        y: up * cos + out * sin,
        z: out * cos - up * sin,
      });
      normals[to] = n.x;
      normals[to + 1] = n.y;
      normals[to + 2] = n.z;
    }
    for (let k: number = 0; k < faces.length; ++k)
      indices[i * faces.length + k] = i * vertices + faces[k]!;
  }
  if (shade)
    shadeCopies(tones, shade, { frame, positions, faces, corners, area });
  const repeated = (values: ArrayLike<number>): number[] => {
    const all: number[] = new Array<number>(count * values.length);
    for (let i: number = 0; i < all.length; ++i)
      all[i] = values[i % values.length]!;
    return all;
  };
  const colors: number[] | undefined = shade || vary?.tone || element.colors
    ? repeated(element.colors ?? new Array<number>(3 * vertices).fill(1)).map(
        (value: number, k: number): number => value * tones[Math.floor(k / (3 * vertices))]!,
      )
    : undefined;
  return {
    ...drawnForm({
      positions,
      normals,
      uvs: element.uvs && repeated(element.uvs),
      ...(element.moreUvs && { moreUvs: element.moreUvs.map(repeated) }),
      ...(colors && { colors }),
      ...(element.reliefWeights && { reliefWeights: repeated(element.reliefWeights) }),
      indices,
      skin: null,
    }),
    frame,
    ...(stem && {
      stem: { ...stem, tip: stem.tip ?? stem.radius, leaves: area * unit * unit },
    }),
  };
}
