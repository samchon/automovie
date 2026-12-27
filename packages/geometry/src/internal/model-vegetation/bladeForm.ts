import type {
  IAutoMovieModelShapeBlade,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import { meshOf } from "../mesh-building/meshOf";
import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import { bendAlong } from "./bendAlong";
import { bladeProfile } from "./bladeProfile";
import { plantForm } from "./plantForm";

/** Draw a strip row by row along its midrib, and once more across itself where it is crossed. */
export function bladeForm(shape: IAutoMovieModelShapeBlade): IModelForm {
  const { length, widths, cup = 0, crossed } = shape;
  const { area, stations, profile } = bladeProfile(shape);
  const copies: number = crossed ? 2 : 1;
  const columns: number = cup ? 3 : 2;
  const pointed: number = Number(!widths[0]!.width) +
    Number(!widths.at(-1)!.width);
  const failure = formCapacityFailure(
    copies * (columns * stations - pointed * (columns - 1)),
    copies * (2 * (stations - 1) - pointed) * (columns - 1) * 3,
    { vertices: 0xffffffff, indices: 0xffffffff },
  );
  if (failure) throw new FormFailure("model.blade", failure.errors);
  const arc: number = shape.bend * (Math.PI / 180);
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const rows = profile();
  for (let copy: number = 0; copy < copies; ++copy) {
    let previous: number = 0;
    let tip: boolean = false;
    for (const { at, width } of rows) {
      const offset: number = positions.length / 3;
      const twist: number = (shape.twist ?? 0) * at * (Math.PI / 180);
      for (let k: number = 0; k < (width ? columns : 1); ++k) {
        const u: number = width ? k / (columns - 1) : 0.5;
        const x: number = width * (u - 0.5);
        const rise: number = cup * x * x;
        const p: IAutoMovieVector3 = bendAlong(
          {
            x: x * cosBinary64(twist) + rise * sinBinary64(twist),
            y: length * at,
            z: rise * cosBinary64(twist) - x * sinBinary64(twist),
          },
          length,
          arc,
        );
        if (copy) positions.push(p.z, p.y, -p.x);
        else positions.push(p.x, p.y, p.z);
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
  }
  return { ...plantForm(meshOf(positions, indices, uvs)), oneSided: area };
}
