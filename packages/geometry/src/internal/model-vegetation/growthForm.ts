import type {
  IAutoMovieModelShapeGrowth,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { meshOf } from "../mesh-building/meshOf";
import type { IModelForm } from "../model-form/IModelForm";
import { radialDirections } from "../model-form/radialDirections";
import { facing, of } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { growthBranches } from "./growthBranches";
import { growthPlan } from "./growthPlan";
import { growthSides } from "./growthSides";
import { plantForm } from "./plantForm";

/**
 * Fit centreline distances to the specified envelope without dilating the measured trunk
 * radius. A width that the trunk or the branches cannot keep is told, and the tree then
 * keeps the proportions in which it grows to its height.
 *
 * @param tell Hears of such a width. Without it the width throws.
 */
export function growthForm(
  shape: IAutoMovieModelShapeGrowth,
  tell: (field: string, reason: string) => void = (_field, reason) => {
  throw new RangeError(reason);
},
): IModelForm {
  if (shape.width !== undefined && shape.width < shape.radius * 2)
    return free("The specified width cannot contain the trunk");
  const sides: readonly number[] = growthSides(shape);
  growthPlan(shape, sides);
  const wood = growthBranches(shape);
  const rings = sides.map((count) => radialDirections(count));
  const thickness: number = shape.radius / shape.levels[0]!.radius;
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const seams: number[][] = [];
  const centres: IAutoMovieVector3[] = [];
  let vertical = Infinity;
  let horizontal = Infinity;
  const limit = shape.width === undefined ? undefined : shape.width / 2;
  for (const { level, rows } of wood) {
    const directions = rings[level]!;
    const n = directions.length;
    let previous: number = 0;
    for (const [i, { translation, rotation, radius }] of rows.entries()) {
      const first = positions.length / 3;
      if (radius) seams.push([first, first + n]);
      for (let j = 0; j <= (radius ? n : 0); ++j) {
        const d = directions[j % n]!;
        const r = radius * thickness;
        const offset = rotateVector(rotation, { x: d.x * r, y: 0, z: d.y * r });
        const { x, y, z } = translation;
        if (y > 0) vertical = Math.min(vertical, (shape.height - offset.y) / y);
        if (limit !== undefined) {
          const distance = hypotBinary64(x, z);
          if (distance > 0) {
            // Solve |s * centre + offset| <= width/2 on the positive scaling ray.
            const along = (x * offset.x + z * offset.z) / distance;
            const across = (x * offset.z - z * offset.x) / distance;
            const reach = Math.sqrt((limit - across) * (limit + across));
            horizontal = Math.min(horizontal, (reach - along) / distance);
          }
        }
        centres.push(translation);
        positions.push(offset.x, offset.y, offset.z);
        uvs.push(j / n, i / (rows.length - 1));
      }
      if (i) for (let j = 0; j < n; ++j) {
        const base = previous + j;
        const top = radius ? first + j : first;
        indices.push(base, top, base + 1);
        if (radius) indices.push(base + 1, top, top + 1);
      }
      previous = first;
    }
  }
  if (limit === undefined) horizontal = vertical;
  else if (horizontal === Infinity && limit === shape.radius)
    horizontal = vertical;
  if (limit !== undefined && (horizontal <= 0 || horizontal === Infinity))
    return free("The specified width cannot contain the branches");
  // Unbounded envelope scaling stays at the initial Infinity sentinel or overflows binary64.
  if (
    vertical <= 0 ||
    horizontal <= 0 ||
    vertical === Infinity ||
    horizontal === Infinity
  )
    throw new RangeError("The grown centreline cannot attain the specified envelope");
  let widest: number = 0;
  for (const [i, centre] of centres.entries()) {
    const p = metres(centre);
    const k = 3 * i;
    const x = positions[k]! + p.x;
    const y = positions[k + 1]! + p.y;
    const z = positions[k + 2]! + p.z;
    positions[k] = x;
    positions[k + 1] = y;
    positions[k + 2] = z;
    widest = Math.max(widest, hypotBinary64(x, z));
    if (
      y - shape.height >
      8 * Number.EPSILON * Math.max(Math.abs(p.y), shape.height)
    )
      throw new RangeError("The specified height cannot contain a branch section");
  }
  if (
    limit !== undefined &&
    Math.abs(widest - limit) > 16 * Number.EPSILON * limit
  )
    tell("width", "The specified width cannot contain the trunk and branches");
  const branches: IAutoMovieTransform[][] = [];
  for (const { rows, level } of wood) if (level === shape.levels.length - 1)
    branches.push(rows.map(({ translation, rotation }) => {
      const position = metres(translation);
      if (vertical === horizontal) return of(position, rotation);
      return facing(position, metres(rotateVector(rotation, { x: 0, y: 1, z: 0 })),
        metres(rotateVector(rotation, { x: 1, y: 0, z: 0 })));
    }));
  return {
    ...plantForm(meshOf(positions, indices, uvs, seams)),
    twigs: { branches, scale: vertical },
  };

  function free(reason: string): IModelForm {
    tell("width", reason);
    const { width: _width, ...grown } = shape;
    return growthForm(grown, tell);
  }

  function metres({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: horizontal * x, y: vertical * y, z: horizontal * z };
  }
}
