import type {
  IAutoMovieExportSource,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { ISurfaceMoment } from "./ISurfaceMoment";

/**
 * Turn the kept samples into one mesh and the weights that lead through them. The first
 * sample is the base, and each other shape is a target. Between two samples their weights
 * cross linearly, so a vertex travels on the straight line between its two places.
 *
 * A sample that equals the base needs no target. A still surface therefore has none, and
 * holds its place by a constant translation, since a clip needs a channel.
 *
 * @reference Khronos, "glTF 2.0", 3.7.2.2 "Morph Targets",
 * https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#morph-targets
 */
export function bindSurfaceMotion(
  kept: readonly ISurfaceMoment[],
  source: readonly string[],
): {
  mesh: IAutoMovieMesh;
  channel: IAutoMovieExportSource.IChannel;
  sample: (seconds: number) => readonly number[];
} {
  const base: IAutoMovieMesh = kept[0]!.mesh;
  const targets: IAutoMovieMeshMorphTarget[] = [];
  const slots: (number | null)[] = kept.map(
    ({ mesh, time }: ISurfaceMoment, index: number): number | null => {
      if (
        index === 0 || (equal(mesh.positions, base.positions) && equal(mesh.normals, base.normals))
      )
        return null;
      targets.push({
        name: `${time} s`,
        positions: subtract(mesh.positions, base.positions),
        normals: mesh.normals && base.normals
          ? subtract(mesh.normals, base.normals)
          : null,
      });
      return targets.length - 1;
    },
  );
  const still: boolean = targets.length === 0;
  const isOrdered: boolean = kept.every(
    (moment: ISurfaceMoment, index: number): boolean =>
      index === 0 || kept[index - 1]!.time <= moment.time,
  );
  return {
    mesh: still ? base : { ...base, targets },
    channel: {
      source,
      path: still ? "translation" : "weights",
      interpolation: "LINEAR",
      times: still
        ? [kept[0]!.time]
        : kept.map(({ time }: ISurfaceMoment): number => time),
    },
    sample: still ? (): readonly number[] => [0, 0, 0] : weigh,
  };

  function weigh(seconds: number): readonly number[] {
    const weights: number[] = new Array<number>(targets.length).fill(0);
    let next: number;
    if (isOrdered) {
      let lo: number = 0;
      let hi: number = kept.length;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (kept[mid]!.time < seconds) lo = mid + 1;
        else hi = mid;
      }
      next = lo < kept.length ? lo : kept.length - 1;
    } else {
      next = kept.findIndex(
        ({ time }: ISurfaceMoment): boolean => time >= seconds,
      );
      if (next < 0) next = kept.length - 1;
    }
    const end: number = kept[next]!.time;
    const start: number = kept[Math.max(0, next - 1)]!.time;
    const u: number =
      next === 0 || seconds >= end ? 1 : (seconds - start) / (end - start);
    const before: number | null | undefined = slots[next - 1];
    const after: number | null = slots[next]!;
    if (typeof before === "number") weights[before] = 1 - u;
    if (after !== null) weights[after] = u;
    return weights;
  }
}

function subtract(a: ArrayLike<number>, b: ArrayLike<number>): number[] {
  return Array.from(a, (value: number, i: number): number => value - b[i]!);
}

function equal(
  a: ArrayLike<number> | null,
  b: ArrayLike<number> | null,
): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) if (a[i] !== b[i]) return false;
  return true;
}
