import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Write the axis-aligned box holding the spheres into the six numbers at
 * `at`: the least x, y and z, then the greatest. A body without spheres gets
 * the empty box, least +Infinity and greatest -Infinity, which overlaps
 * nothing.
 *
 * @param out The boxes, six numbers a box.
 * @param at Where the box starts in `out`.
 * @param centres The spheres' centres.
 * @param radii The spheres' radii, metres, one per centre.
 */
export function boundHumanAuditSpheres(
  out: Float64Array,
  at: number,
  centres: readonly IAutoMovieVector3[],
  radii: readonly number[],
): void {
  out.fill(Infinity, at, at + 3);
  out.fill(-Infinity, at + 3, at + 6);
  for (let s: number = 0; s < centres.length; ++s) {
    const { x, y, z }: IAutoMovieVector3 = centres[s]!;
    const r: number = radii[s]!;
    out[at] = Math.min(out[at]!, x - r);
    out[at + 1] = Math.min(out[at + 1]!, y - r);
    out[at + 2] = Math.min(out[at + 2]!, z - r);
    out[at + 3] = Math.max(out[at + 3]!, x + r);
    out[at + 4] = Math.max(out[at + 4]!, y + r);
    out[at + 5] = Math.max(out[at + 5]!, z + r);
  }
}
