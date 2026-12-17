import type { IAutoMovieModelShapeMasonry } from "@automovie/interface";

import type { IModelForm } from "../IModelForm";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { createModelPrimitive } from "./createModelPrimitive";

/**
 * A wall of blocks in half bond, each loose block a box and the others merged
 * into the fewest boxes their courses allow, from the lowest course up.
 *
 * Rows of one height with every second one shifted by half a block are those of
 * `svm_brick` of Blender `93044e114a` (`intern/cycles/kernel/svm/brick.h`) at
 * its default offset. Blocks that do not break merge along their row and then
 * over equal rows, as `greedy_mesh_cross_section` of Veloren `e9bd5eb5be`
 * (`voxygen/src/mesh/greedy.rs`) merges equal faces.
 *
 * @returns The form, with the numbers of the solids that leave one by one.
 * @throws {Error} If a size is invalid, the loose rectangle leaves the wall's
 *   face or no block's centre lies in it.
 */
export function formModelMasonry(
  shape: IAutoMovieModelShapeMasonry,
): IModelForm & { readonly loose: readonly number[] } {
  const { width, height, depth, block, loose: hole } = shape;
  for (const [name, value] of [
    ["width", width],
    ["height", height],
    ["depth", depth],
    ["block's width", block.width],
    ["block's height", block.height],
    ["loose width", hole.width],
    ["loose height", hole.height],
  ] as const)
    if (!(value > 0 && value < Infinity))
      throw new Error(`its ${name} of ${value} is no positive length`);
  const end: number = width / 2;
  if (
    !(
      Math.abs(hole.x) + hole.width / 2 <= end &&
      hole.bottom >= 0 &&
      hole.bottom + hole.height <= height
    )
  )
    throw new Error("its loose rectangle leaves the wall's face");

  const solids: IModelSolid[] = [];
  const loose: number[] = [];
  const add = (from: number, to: number, low: number, high: number): void => {
    solids.push(
      createModelPrimitive(
        { type: "box", width: to - from, height: high - low, depth },
        {
          position: { x: (from + to) / 2, y: (low + high - height) / 2, z: 0 },
          rotation: MODEL_ORIGIN.rotation,
        },
      ),
    );
  };
  // The bottom of the courses that hold no loose block and are not yet laid.
  let whole: number = 0;
  for (let course: number = 0; course * block.height < height; ++course) {
    const low: number = course * block.height;
    const high: number = Math.min(low + block.height, height);
    const middle: number = (low + high) / 2;
    if (middle < hole.bottom || middle > hole.bottom + hole.height) continue;
    const start: number = -end - ((course % 2) * block.width) / 2;
    const broken: (readonly [from: number, to: number])[] = [];
    for (let k: number = 0; start + k * block.width < end; ++k) {
      const from: number = Math.max(start + k * block.width, -end);
      const to: number = Math.min(start + (k + 1) * block.width, end);
      if (Math.abs((from + to) / 2 - hole.x) <= hole.width / 2)
        broken.push([from, to]);
    }
    if (broken.length === 0) continue;
    if (whole < low) add(-end, end, whole, low);
    whole = high;
    // The blocks a rectangle holds in one course are consecutive.
    const first: number = broken[0]![0];
    const last: number = broken[broken.length - 1]![1];
    if (first > -end) add(-end, first, low, high);
    for (const [from, to] of broken) {
      loose.push(solids.length);
      add(from, to, low, high);
    }
    if (last < end) add(last, end, low, high);
  }
  if (loose.length === 0)
    throw new Error(
      `no block's centre lies in its loose rectangle; the blocks are ${block.width} by ${block.height} m in half bond from its lower edge`,
    );
  if (whole < height) add(-end, end, whole, height);
  return { solids, drawn: null, surface: null, nested: null, loose };
}
