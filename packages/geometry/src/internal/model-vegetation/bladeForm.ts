import type { IAutoMovieModelShapeBlade } from "@automovie/interface";

import { writeSineCosine } from "../binary64/binary64Operations";
import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import { meshOf } from "../mesh-building/meshOf";
import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import { bladeProfile } from "./bladeProfile";
import { plantForm } from "./plantForm";

const TRIG_SC: Float64Array = new Float64Array(2);

/** Draw a strip row by row along its midrib, and once more across itself where it is crossed. */
export function bladeForm(shape: IAutoMovieModelShapeBlade): IModelForm {
  const { length, widths, cup = 0, crossed } = shape;
  const twistDeg: number = shape.twist ?? 0;
  const { area, stations, profile } = bladeProfile(shape);
  const copies: number = crossed ? 2 : 1;
  const groove = shape.fuller;
  const columns: number = groove ? 5 : cup ? 3 : 2;
  const pointed: number = Number(!widths[0]!.width) +
    Number(!widths.at(-1)!.width);
  const failure = formCapacityFailure(
    copies * (columns * stations - pointed * (columns - 1)),
    copies * (2 * (stations - 1) - pointed) * (columns - 1) * 3,
    { vertices: 0xffffffff, indices: 0xffffffff },
  );
  if (failure) throw new FormFailure("model.blade", failure.errors);
  const arc: number = shape.bend * (Math.PI / 180);
  const twistRad: number = twistDeg * (Math.PI / 180);
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const rows = profile();
  let previous: number = 0;
  let tip: boolean = false;
  for (const { at, width } of rows) {
    const offset: number = positions.length / 3;
    const twist: number = twistRad * at;
    let twistSin: number = 0;
    let twistCos: number = 1;
    if (twist) {
      writeSineCosine(twist, TRIG_SC, 0);
      twistSin = TRIG_SC[0]!;
      twistCos = TRIG_SC[1]!;
    }
    const y: number = length * at;
    const turn: number = arc * at;
    let bendSin: number = 0;
    let bendCos: number = 1;
    let yBase: number = y;
    let zBase: number = 0;
    if (turn) {
      writeSineCosine(turn / 2, TRIG_SC, 0);
      const halfSin: number = TRIG_SC[0]!;
      const halfCos: number = TRIG_SC[1]!;
      bendSin = 2 * halfSin * halfCos;
      const twoHalfSq: number = 2 * (halfSin * halfSin);
      bendCos = 1 - twoHalfSq;
      yBase = y * (bendSin / turn);
      zBase = -y * (twoHalfSq / turn);
    }
    const count: number = width ? columns : 1;
    for (let k: number = 0; k < count; ++k) {
      const u: number = !width ? 0.5 : groove && (k === 1 || k === 3)
        ? 0.5 + (k - 2) * groove.width / 2
        : k / (columns - 1);
      const x: number = width * (u - 0.5);
      const rise: number = cup * x * x - (groove && width && k === 2 ? groove.depth : 0);
      const px: number = x * twistCos + rise * twistSin;
      const pz: number = rise * twistCos - x * twistSin;
      positions.push(px, yBase + bendSin * pz, zBase + bendCos * pz);
      uvs.push(u, at);
    }
    if (at > 0) for (let k: number = 0; k < columns - 1; ++k) {
      const lower: number = tip ? previous : previous + k;
      const upper: number = width ? offset + k : offset;
      if (!tip) indices.push(lower, lower + 1, upper);
      if (width) indices.push(tip ? lower : lower + 1, upper + 1, upper);
    }
    previous = offset;
    tip = !width;
  }
  if (crossed) {
    const copy0Verts: number = positions.length / 3;
    const copy0PosLen: number = positions.length;
    const copy0UvLen: number = uvs.length;
    const copy0IdxLen: number = indices.length;
    for (let i: number = 0; i < copy0PosLen; i += 3)
      positions.push(positions[i + 2]!, positions[i + 1]!, -positions[i]!);
    for (let i: number = 0; i < copy0UvLen; ++i)
      uvs.push(uvs[i]!);
    for (let i: number = 0; i < copy0IdxLen; ++i)
      indices.push(indices[i]! + copy0Verts);
  }
  return { ...plantForm(meshOf(positions, indices, uvs)), oneSided: area };
}
