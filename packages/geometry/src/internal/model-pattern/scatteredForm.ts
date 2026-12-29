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
  const srcPos: ArrayLike<number> = element.positions;
  const vertices: number = srcPos.length / 3;
  let height: number = 0;
  for (let k: number = 0; k < srcPos.length; k += 3) {
    const py: number = srcPos[k + 1]!;
    if (py > height) height = py;
  }
  if (vary?.bend && height <= 0)
    throw new RangeError("An element that bends needs a height along its Y axis");
  const faces: ArrayLike<number> = element.indices!;
  const faceCount: number = faces.length;
  const failure = formCapacityFailure(count * vertices, count * faceCount, {
    vertices: 0xffffffff,
    indices: 0xffffffff,
  });
  if (failure) throw new FormFailure("model.pattern", failure.errors);
  const own: ArrayLike<number> | null = element.normals;
  const positions: number[] = new Array<number>(3 * count * vertices);
  const normals: number[] | null = own &&
    new Array<number>(3 * count * vertices);
  const indices: number[] = new Array<number>(count * faceCount);
  const tones: number[] = new Array<number>(count);
  const corners: IAutoMovieVector3[] | null = vary?.bend || shade
    ? Array.from({ length: vertices }, (_, k): IAutoMovieVector3 => ({
        x: srcPos[3 * k]!,
        y: srcPos[3 * k + 1]!,
        z: srcPos[3 * k + 2]!,
      }))
    : null;
  const invHeight: number = height || 1;
  for (let i: number = 0; i < count; ++i) {
    const { origin, rotation, size, bend, tone } = read(i);
    tones[i] = tone;
    const ox: number = origin.x;
    const oy: number = origin.y;
    const oz: number = origin.z;
    // Compute 3x3 rotation matrix once per placement to avoid per-vertex object allocations.
    const qx: number = rotation.x;
    const qy: number = rotation.y;
    const qz: number = rotation.z;
    const qw: number = rotation.w;
    const xx: number = qx * qx;
    const yy: number = qy * qy;
    const zz: number = qz * qz;
    const xy: number = qx * qy;
    const xz: number = qx * qz;
    const yz: number = qy * qz;
    const wx: number = qw * qx;
    const wy: number = qw * qy;
    const wz: number = qw * qz;
    const r00: number = 1 - 2 * (yy + zz);
    const r01: number = 2 * (xy - wz);
    const r02: number = 2 * (xz + wy);
    const r10: number = 2 * (xy + wz);
    const r11: number = 1 - 2 * (xx + zz);
    const r12: number = 2 * (yz - wx);
    const r20: number = 2 * (xz - wy);
    const r21: number = 2 * (yz + wx);
    const r22: number = 1 - 2 * (xx + yy);
    const s00: number = r00 * size;
    const s01: number = r01 * size;
    const s02: number = r02 * size;
    const s10: number = r10 * size;
    const s11: number = r11 * size;
    const s12: number = r12 * size;
    const s20: number = r20 * size;
    const s21: number = r21 * size;
    const s22: number = r22 * size;
    const arc: number = bend * (Math.PI / 180);
    const vBase: number = i * vertices;
    if (arc !== 0) {
      for (let k: number = 0; k < vertices; ++k) {
        const corner: IAutoMovieVector3 = corners![k]!;
        const bent = bendAlong(corner, height, arc);
        const bx: number = bent.x;
        const by: number = bent.y;
        const bz: number = bent.z;
        const to: number = 3 * (vBase + k);
        positions[to] = ox + s00 * bx + s01 * by + s02 * bz;
        positions[to + 1] = oy + s10 * bx + s11 * by + s12 * bz;
        positions[to + 2] = oz + s20 * bx + s21 * by + s22 * bz;
        if (!own || !normals) continue;
        const sin: number = bent.sin;
        const cos: number = bent.cos;
        const nx0: number = own[3 * k]!;
        const up: number = own[3 * k + 1]!;
        const out: number = own[3 * k + 2]!;
        const ny0: number = up * cos + out * sin;
        const nz0: number = out * cos - up * sin;
        normals[to] = r00 * nx0 + r01 * ny0 + r02 * nz0;
        normals[to + 1] = r10 * nx0 + r11 * ny0 + r12 * nz0;
        normals[to + 2] = r20 * nx0 + r21 * ny0 + r22 * nz0;
      }
    } else {
      for (let k: number = 0; k < vertices; ++k) {
        const k3: number = 3 * k;
        const cx: number = srcPos[k3]!;
        const cy: number = srcPos[k3 + 1]!;
        const cz: number = srcPos[k3 + 2]!;
        const to: number = 3 * (vBase + k);
        positions[to] = ox + s00 * cx + s01 * cy + s02 * cz;
        positions[to + 1] = oy + s10 * cx + s11 * cy + s12 * cz;
        positions[to + 2] = oz + s20 * cx + s21 * cy + s22 * cz;
        if (!own || !normals) continue;
        // Preserve the sign of zero even on a horizontal, unbent element.
        const sin: number = arc * (cy / invHeight);
        const nx0: number = own[k3]!;
        const up: number = own[k3 + 1]!;
        const out: number = own[k3 + 2]!;
        const ny0: number = up + out * sin;
        const nz0: number = out - up * sin;
        normals[to] = r00 * nx0 + r01 * ny0 + r02 * nz0;
        normals[to + 1] = r10 * nx0 + r11 * ny0 + r12 * nz0;
        normals[to + 2] = r20 * nx0 + r21 * ny0 + r22 * nz0;
      }
    }
    const idxBase: number = i * faceCount;
    for (let k: number = 0; k < faceCount; ++k)
      indices[idxBase + k] = vBase + faces[k]!;
  }
  if (shade)
    shadeCopies(tones, shade, { frame, positions, faces, corners: corners!, area });
  const repeated = (values: ArrayLike<number>): number[] => {
    const len: number = values.length;
    const all: number[] = new Array<number>(count * len);
    for (let i: number = 0; i < count; ++i) {
      const off: number = i * len;
      for (let k: number = 0; k < len; ++k) all[off + k] = values[k]!;
    }
    return all;
  };
  let colors: number[] | undefined;
  if (shade || vary?.tone || element.colors) {
    const baseLen: number = 3 * vertices;
    const baseColors: ArrayLike<number> | null = element.colors ?? null;
    colors = new Array<number>(count * baseLen);
    for (let i: number = 0; i < count; ++i) {
      const t: number = tones[i]!;
      const off: number = i * baseLen;
      if (baseColors) {
        for (let k: number = 0; k < baseLen; ++k) colors[off + k] = baseColors[k]! * t;
      } else {
        for (let k: number = 0; k < baseLen; ++k) colors[off + k] = t;
      }
    }
  }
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
