import { thinLoftCreases } from "./thinLoftCreases";

/**
 * Keep one crossing of each smooth vertex's own sheet for the case where a
 * projection lands on the wrong side of a fold. A wide crease first lands
 * with its corners held. Thinning releases some of them to move as smooth
 * vertices, with the normals from that first landing.
 *
 * @param marks Grid crossings per sheet, each followed by its outward normal.
 * @param origin First grid corner in the frame of the composition.
 * @param unit Length of one grid step.
 */
export function prepareLoftReturns(
  marks: readonly (readonly (readonly number[])[])[],
  origin: readonly number[],
  unit: number,
): {
  readonly seeds: Float64Array;
  readonly choose: (id: number, nx: number, ny: number, nz: number) => void;
  readonly thin: (
    faces: readonly (readonly number[])[],
    creased: boolean[],
    held: Iterable<number>,
    normals: readonly number[],
    corners: ReadonlySet<number>,
    skinsOf: (id: number) => readonly (readonly number[])[],
  ) => void;
} {
  const seeds = new Float64Array(3 * marks.length);
  const choose = (id: number, nx: number, ny: number, nz: number): void => {
    let best = -Infinity;
    for (const mark of marks[id]!) {
      const support = mark[3]! * nx + mark[4]! * ny + mark[5]! * nz;
      if (support <= best) continue;
      best = support;
      for (let a = 0; a < 3; ++a)
        seeds[3 * id + a] = origin[a]! + unit * mark[a]!;
    }
  };
  return {
    seeds,
    choose,
    thin(faces, creased, held, normals, corners, skinsOf) {
      thinLoftCreases({ faces, creased, corners, skinsOf });
      // A crossing at the origin is valid. Membership before and after
      // thinning alone tells which vertices still need their crossing.
      for (const id of held) {
        if (creased[id]) continue;
        const o = 3 * id;
        choose(id, normals[o]!, normals[o + 1]!, normals[o + 2]!);
      }
    },
  };
}
