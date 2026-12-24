import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { radialDirections } from "../model-form/radialDirections";
import { facing, of } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IGrowthRule } from "./IGrowthRule";
import { growthBranches } from "./growthBranches";

/**
 * Grow the limbs and bring them to their metres.
 *
 * Centre lines are stretched until the highest and the farthest point of the limbs,
 * taken round with these sides, stand at the stated height and width. Radii keep their
 * share of the base's, so a measured base is not thickened by the stretch. A width that the base or the
 * limbs cannot keep is told, and the growth then keeps the proportions in which it
 * grows to its height.
 */
export function fitGrowth(
  rule: IGrowthRule,
  sides: readonly number[],
  tell: (field: string, reason: string) => void,
): {
  wood: ReturnType<typeof growthBranches>;

  /** Metres of height for one unit of the growth. */
  scale: number;

  /** Metres of radius for one unit of it. */
  thickness: number;

  /** A point of the centre lines in metres. */
  metres: (point: IAutoMovieVector3) => IAutoMovieVector3;

  /** A station of a limb in metres, turned with its stretched direction. */
  place: (station: IAutoMovieTransform) => IAutoMovieTransform;
} {
  const wood = growthBranches(rule);
  const { fit } = rule;
  if (!fit)
    return {
      wood,
      scale: 1,
      thickness: 1,
      metres: (point) => point,
      place: ({ translation, rotation }) => of(translation, rotation),
    };
  const thickness: number = fit.radius / rule.levels[0]!.radius;
  const rings = sides.map((count) => radialDirections(count));
  let limit: number | undefined = fit.width === undefined
    ? undefined
    : fit.width / 2;
  if (limit !== undefined && limit < fit.radius)
    free("The specified width cannot contain the base");
  let vertical: number = Infinity;
  let horizontal: number = Infinity;
  for (const { level, rows } of wood)
    for (const { translation: { x, y, z }, rotation, radius } of rows) {
      const r: number = radius * thickness;
      const distance: number = hypotBinary64(x, z);
      for (const d of r ? rings[level]! : [{ x: 0, y: 0 }]) {
        const offset = rotateVector(rotation, { x: d.x * r, y: 0, z: d.y * r });
        if (y > 0) vertical = Math.min(vertical, (fit.height - offset.y) / y);
        if (limit === undefined || distance <= 0) continue;
        // Solve |s * centre + offset| <= width/2 on the positive scaling ray.
        const along: number = (x * offset.x + z * offset.z) / distance;
        const across: number = (x * offset.z - z * offset.x) / distance;
        const reach: number = Math.sqrt(Math.max(0, (limit - across) * (limit + across)));
        horizontal = Math.min(horizontal, (reach - along) / distance);
      }
    }
  if (limit !== undefined && (horizontal <= 0 || (horizontal === Infinity && limit !== fit.radius)))
    free("The specified width cannot contain the limbs");
  if (limit === undefined || horizontal === Infinity) horizontal = vertical;
  // Unbounded envelope scaling stays at the initial Infinity sentinel or overflows binary64.
  if (vertical <= 0 || vertical === Infinity)
    throw new RangeError("The grown centreline cannot attain the specified envelope");
  return {
    wood,
    scale: vertical,
    thickness,
    metres,
    place({ translation, rotation }) {
      const position: IAutoMovieVector3 = metres(translation);
      if (vertical === horizontal) return of(position, rotation);
      return facing(position, metres(rotateVector(rotation, { x: 0, y: 1, z: 0 })),
        metres(rotateVector(rotation, { x: 1, y: 0, z: 0 })));
    },
  };

  function free(reason: string): void {
    tell("rule", reason);
    limit = undefined;
  }

  function metres({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: horizontal * x, y: vertical * y, z: horizontal * z };
  }
}
