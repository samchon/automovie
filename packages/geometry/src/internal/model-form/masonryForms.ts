import type { IAutoMovieModelShapeMasonry } from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";
import type { IModelForm } from "./IModelForm";
import { primitiveForm } from "./primitiveForm";

export function masonryForms(shape: IAutoMovieModelShapeMasonry): IModelForm[] {
  const { width, height, depth, block, loose } = shape;
  const rows: number = Math.ceil(height / block.height);
  const columns: number = Math.ceil(width / block.width) + 1;
  if (!(Math.min(width, height, depth, block.width, block.height, loose.width, loose.height) > 0
    && loose.bottom >= 0 && rows * columns < 0xffffffff))
    throw new RangeError("Invalid course or block size");
  const result: IModelForm[] = [];
  let fixed: number = 0;
  for (let row: number = 0; row < rows; ++row) {
    const bottom: number = row * block.height;
    const top: number = Math.min(height, (row + 1) * block.height);
    const y: number = (top + bottom) / 2;
    if (y < loose.bottom || y > loose.bottom + loose.height) continue;
    let start: number = 0;
    for (let col: number = 0; col < columns; ++col) {
      const left: number = Math.max(0, (col - (row % 2) / 2) * block.width);
      const right: number = Math.min(width, (col + 1 - (row % 2) / 2) * block.width);
      if (left >= right || Math.abs((left + right - width) / 2 - loose.x) > loose.width / 2) continue;
      if (!start && bottom > fixed) box(0, width, fixed, bottom);
      if (start < left) box(start, left, bottom, top);
      box(left, right, bottom, top, true);
      start = right;
      fixed = top;
    }
    if (start && start < width) box(start, width, bottom, top);
  }
  if (fixed < height) box(0, width, fixed, height);
  return result;

  function box(left: number, right: number, bottom: number, top: number, detached: boolean = false): void {
    const form: IModelForm = primitiveForm({ type: "box", width: right - left, height: top - bottom, depth }, {
      ...identity(), translation: { x: (left + right - width) / 2, y: (bottom + top - height) / 2, z: 0 },
    });
    result.push(detached ? { ...form, loose: true } : form);
  }
}
