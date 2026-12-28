import type {
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { radialDirections } from "../model-form/radialDirections";
import { roundSegments } from "../model-form/roundSegments";
import { facing, of } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IGrownLimb } from "./IGrownLimb";
import type { IGrowthEnvelope } from "./IGrowthEnvelope";
import type { IGrowthRule } from "./IGrowthRule";
import { growLimbs } from "./growLimbs";
import { pruneLimbs } from "./pruneLimbs";

const UNIT_X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UNIT_Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Grow the limbs, bring them to their metres and trim them.
 *
 * Centre lines are stretched until the highest and the farthest point of the limbs,
 * taken round with the sides they are drawn with, stand at the stated height and width.
 * Radii keep their share of the base's, so a measured base is not thickened by the
 * stretch. A width that the base or the limbs cannot keep is told, and the growth then
 * keeps the proportions in which it grows to its height. What a stated most leaves out
 * is told too.
 *
 * @param tell Hears the field of the rule that could not be kept, and why.
 */
export function fitGrowth(
  rule: IGrowthRule,
  tell: (field: string, reason: string) => void,
  envelope?: IGrowthEnvelope,
): fitGrowth.IFitted {
  const { wood, missed, pointed } = growLimbs(rule);
  if (missed !== null)
    tell("most", `The growth has more than ${rule.most} sections; the limb "${missed}" and those after it, from the origin outward, are left out`);
  if (pointed)
    tell("limbs", `${pointed} limbs stand on the point that another one runs out to and are left out, for it has no thickness there`);
  const { fit } = rule;
  const thickness: number = fit ? fit.radius / rule.radius : 1;
  const circles: Map<number, readonly IAutoMovieVector2[]> = new Map();
  // Thin limbs come by the thousand and are shaded round, so the error alone counts and
  // not how sharply their sides meet.
  const ring = ({ limb, rows }: IGrownLimb): readonly IAutoMovieVector2[] => {
    const count: number = rule.limbs[limb]!.sides ??
      roundSegments(rows[0]!.radius * thickness, 360, { turn: 90 });
    const known: readonly IAutoMovieVector2[] | undefined = circles.get(count);
    if (known) return known;
    const made: readonly IAutoMovieVector2[] = radialDirections(count);
    circles.set(count, made);
    return made;
  };
  let horizontal: number = 1;
  let vertical: number = 1;
  if (fit && wood.length) {
    let limit: number | undefined = fit.width === undefined
      ? undefined
      : fit.width / 2;
    if (limit !== undefined && limit < fit.radius) {
      tell("fit.width", "The specified width cannot contain the base");
      limit = undefined;
    }
    vertical = Infinity;
    horizontal = Infinity;
    for (const limb of wood) {
      const directions: readonly IAutoMovieVector2[] = ring(limb);
      for (const { translation: { x, y, z }, rotation, radius } of limb.rows) {
        const r: number = radius * thickness;
        const distance: number = hypotBinary64(x, z);
        if (!r) {
          if (y > 0) vertical = Math.min(vertical, fit.height / y);
          if (limit !== undefined && distance > 0)
            horizontal = Math.min(horizontal, limit / distance);
          continue;
        }
        const ex: IAutoMovieVector3 = rotateVector(rotation, UNIT_X);
        const ez: IAutoMovieVector3 = rotateVector(rotation, UNIT_Z);
        const rxX: number = ex.x * r;
        const rxY: number = ex.y * r;
        const rxZ: number = ex.z * r;
        const rzX: number = ez.x * r;
        const rzY: number = ez.y * r;
        const rzZ: number = ez.z * r;
        for (let k: number = 0; k < directions.length; ++k) {
          const d: IAutoMovieVector2 = directions[k]!;
          const ox: number = d.x * rxX + d.y * rzX;
          const oy: number = d.x * rxY + d.y * rzY;
          const oz: number = d.x * rxZ + d.y * rzZ;
          if (y > 0) vertical = Math.min(vertical, (fit.height - oy) / y);
          if (limit === undefined || distance <= 0) continue;
          // Solve |s * centre + offset| <= width/2 on the positive scaling ray.
          const along: number = (x * ox + z * oz) / distance;
          const across: number = (x * oz - z * ox) / distance;
          const reach: number = Math.sqrt(
            Math.max(0, (limit - across) * (limit + across)),
          );
          horizontal = Math.min(horizontal, (reach - along) / distance);
        }
      }
    }
    if (
      limit !== undefined &&
      (horizontal <= 0 ||
      (horizontal === Infinity &&
      limit !== fit.radius))
    ) {
      tell("fit.width", "The specified width cannot contain the limbs");
      limit = undefined;
    }
    if (limit === undefined || horizontal === Infinity) horizontal = vertical;
    // Unbounded envelope scaling stays at the initial Infinity sentinel or overflows binary64.
    if (vertical <= 0 || vertical === Infinity)
      throw new RangeError("The grown centreline cannot attain the specified envelope");
  }
  const metres = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: horizontal * x,
    y: vertical * y,
    z: horizontal * z,
  });
  return {
    wood: envelope ? pruneLimbs(wood, metres, envelope) : wood,
    scale: vertical,
    thickness,
    ring,
    metres,
    place({ translation, rotation }) {
      const position: IAutoMovieVector3 = metres(translation);
      if (vertical === horizontal) return of(position, rotation);
      return facing(
        position,
        metres(rotateVector(rotation, { x: 0, y: 1, z: 0 })),
        metres(rotateVector(rotation, { x: 1, y: 0, z: 0 })),
      );
    },
  };
}
export namespace fitGrowth {
  /** A growth with its metres. */
  export interface IFitted {
    readonly wood: readonly IGrownLimb[];

    /** Metres of height for one unit of the growth. */
    readonly scale: number;

    /** Metres of radius for one unit of it. */
    readonly thickness: number;

    /** The directions of a limb's flat sides, on a unit circle. */
    readonly ring: (limb: IGrownLimb) => readonly IAutoMovieVector2[];

    /** A point of the centre lines in metres. */
    readonly metres: (point: IAutoMovieVector3) => IAutoMovieVector3;

    /** A station of a limb in metres, turned with its stretched direction. */
    readonly place: (station: IAutoMovieTransform) => IAutoMovieTransform;
  }
}
