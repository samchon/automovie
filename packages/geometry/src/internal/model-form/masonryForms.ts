import type { IAutoMovieModelShapeMasonry } from "@automovie/interface";

import { latticeShift } from "../model-pattern/latticeShift";
import { identity } from "../rigid-transforms/transform/identity";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import { primitiveForm } from "./primitiveForm";

/** Every second course begins half a block before the wall. */
const HALF_BOND: readonly number[] = [0, -0.5];

/** The lattice of a half bond, with the blocks that hold together joined into as few boxes as they fill. */
export function masonryForms(shape: IAutoMovieModelShapeMasonry): IModelForm[] {
  const { width, height, depth, block, loose } = shape;
  const rows: number = Math.ceil(height / block.height);
  const columns: number = Math.ceil(width / block.width) + 1;
  if (
    Math.min(width, height, depth, block.width, block.height) <= 0 ||
    rows * columns >= 0xffffffff
  )
    throw new RangeError("Invalid course or block size");
  if (loose.width <= 0 || loose.height <= 0 || loose.bottom < 0 || loose.bottom + loose.height > height ||
    Math.abs(loose.x) + loose.width / 2 > width / 2)
    reject("The loose rectangle extends beyond the wall or has no area.");
  const result: IModelForm[] = [];
  let fixed: number = 0;
  for (let row: number = 0; row < rows; ++row) {
    const bottom: number = row * block.height;
    const top: number = Math.min(height, (row + 1) * block.height);
    const y: number = (top + bottom) / 2;
    if (y < loose.bottom || y > loose.bottom + loose.height) continue;
    const shift: number = latticeShift(HALF_BOND, row);
    let start: number = 0;
    for (let col: number = 0; col < columns; ++col) {
      const left: number = Math.max(0, (col + shift) * block.width);
      const right: number = Math.min(width, (col + 1 + shift) * block.width);
      if (
        left >= right ||
        Math.abs((left + right - width) / 2 - loose.x) > loose.width / 2
      )
        continue;
      if (!start && bottom > fixed) box(0, width, fixed, bottom);
      if (start < left) box(start, left, bottom, top);
      box(left, right, bottom, top, true);
      start = right;
      fixed = top;
    }
    if (start && start < width) box(start, width, bottom, top);
  }
  if (!fixed) reject("The loose rectangle contains no block centre.");
  if (fixed < height) box(0, width, fixed, height);
  return result;

  function reject(reason: string): never {
    throw new FormFailure("model.form", [
      {
        domain: "geometry",
        kind: "measurement",
        severity: "error",
        path: "$.loose",
        value: loose,
        expected: "A positive rectangle on the wall enclosing at least one block centre.",
        reason,
        fix: "Move or resize the loose rectangle inside the wall.",
      },
    ]);
  }

  function box(
    left: number,
    right: number,
    bottom: number,
    top: number,
    detached: boolean = false,
  ): void {
    const form: IModelForm = primitiveForm(
      { type: "box", width: right - left, height: top - bottom, depth },
      {
        ...identity(),
        translation: {
          x: (left + right - width) / 2,
          y: (bottom + top - height) / 2,
          z: 0,
        },
      },
    );
    result.push(detached ? { ...form, loose: true } : form);
  }
}
